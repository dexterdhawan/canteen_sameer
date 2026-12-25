import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { BLUEPRINT_LIMITS, type UserProfile } from '../types';

export interface ProfileFormInput {
  displayName: string;
  rollNumber: string;
  department: string;
  semester: string;
  phone: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  emailVerified: boolean;
  isAdmin: boolean;
  needsProfile: boolean;
  loginWithGoogle: () => Promise<UserProfile | null>;
  loginWithEmail: (email: string, password: string) => Promise<{
    user: User;
    profile: UserProfile | null;
    emailVerified: boolean;
  }>;
  signupWithEmail: (email: string, password: string) => Promise<{
    user: User;
    emailSent: boolean;
  }>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  reloadVerificationStatus: () => Promise<{
    emailVerified: boolean;
    profile: UserProfile | null;
  }>;
  logout: () => Promise<void>;
  saveUserProfile: (input: ProfileFormInput) => Promise<UserProfile>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeProfileInput(input: ProfileFormInput): ProfileFormInput {
  const displayName = input.displayName.trim().slice(0, BLUEPRINT_LIMITS.displayName.max);
  const rollNumber = input.rollNumber.trim().slice(0, BLUEPRINT_LIMITS.rollNumber.max);
  const department = input.department.trim().slice(0, BLUEPRINT_LIMITS.department.max);
  const semester = input.semester.trim().slice(0, BLUEPRINT_LIMITS.semester.max);
  const phone = input.phone.trim().slice(0, BLUEPRINT_LIMITS.phone.max);

  if (displayName.length < BLUEPRINT_LIMITS.displayName.min) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (
    rollNumber.length < BLUEPRINT_LIMITS.rollNumber.min ||
    !BLUEPRINT_LIMITS.rollNumber.pattern.test(rollNumber)
  ) {
    throw new Error('Enter a valid University Roll Number or Staff ID (letters, numbers, /, -).');
  }
  if (department.length < BLUEPRINT_LIMITS.department.min) {
    throw new Error('Please choose your department.');
  }
  if (semester.length < BLUEPRINT_LIMITS.semester.min) {
    throw new Error('Please select your semester.');
  }
  if (phone.length < BLUEPRINT_LIMITS.phone.min || !BLUEPRINT_LIMITS.phone.pattern.test(phone)) {
    throw new Error('Please enter a valid phone number.');
  }

  return { displayName, rollNumber, department, semester, phone };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const fetchProfileAndRole = useCallback(async (firebaseUser: User) => {
    // Firestore security rules require email_verified == true for profile & role reads.
    if (!firebaseUser.emailVerified) {
      setProfile(null);
      setIsAdminDoc(false);
      setEmailVerified(false);
      return null;
    }

    setEmailVerified(true);
    const profilePath = `users/${firebaseUser.uid}`;
    let loadedProfile: UserProfile | null = null;
    try {
      const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (snap.exists()) {
        loadedProfile = snap.data() as UserProfile;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }

    let adminFlag = false;
    if (firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
      adminFlag = true;
    } else {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        adminFlag = adminSnap.exists();
      } catch {
        adminFlag = false;
      }
    }

    setProfile(loadedProfile);
    setIsAdminDoc(adminFlag);
    return loadedProfile;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setEmailVerified(false);
        setProfile(null);
        setIsAdminDoc(false);
        setAuthReady(true);
        return;
      }

      setEmailVerified(firebaseUser.emailVerified);
      try {
        await fetchProfileAndRole(firebaseUser);
      } catch (error) {
        console.error('Failed to load user profile:', error);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [fetchProfileAndRole]);

  const loginWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleProvider);
    setUser(credential.user);
    setEmailVerified(credential.user.emailVerified);
    return fetchProfileAndRole(credential.user);
  }, [fetchProfileAndRole]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      setUser(credential.user);
      setEmailVerified(credential.user.emailVerified);
      const loadedProfile = await fetchProfileAndRole(credential.user);
      return {
        user: credential.user,
        profile: loadedProfile,
        emailVerified: credential.user.emailVerified,
      };
    },
    [fetchProfileAndRole],
  );

  const signupWithEmail = useCallback(async (email: string, password: string) => {
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    setUser(credential.user);
    setEmailVerified(credential.user.emailVerified);
    setProfile(null);
    setIsAdminDoc(false);

    let emailSent = false;
    try {
      await sendEmailVerification(credential.user);
      emailSent = true;
    } catch (error) {
      console.warn('Could not send initial verification email:', error);
    }
    return { user: credential.user, emailSent };
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('Please sign in first to resend your verification email.');
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const reloadVerificationStatus = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      return { emailVerified: false, profile: null };
    }
    await current.reload();
    await current.getIdToken(true);
    setUser(current);
    setEmailVerified(current.emailVerified);
    const loadedProfile = current.emailVerified ? await fetchProfileAndRole(current) : null;
    return { emailVerified: current.emailVerified, profile: loadedProfile };
  }, [fetchProfileAndRole]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setEmailVerified(false);
    setProfile(null);
    setIsAdminDoc(false);
  }, []);

  const saveUserProfile = useCallback(
    async (input: ProfileFormInput): Promise<UserProfile> => {
      if (!user || !user.email) {
        throw new Error('Please sign in first before saving your university profile.');
      }
      if (!emailVerified) {
        throw new Error(
          'Please verify your email address first using the link sent to your inbox.',
        );
      }
      const clean = sanitizeProfileInput(input);
      const docRef = doc(db, 'users', user.uid);
      const path = `users/${user.uid}`;
      const computedIsAdmin =
        emailVerified &&
        user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (profile) {
        try {
          await updateDoc(docRef, {
            displayName: clean.displayName,
            rollNumber: clean.rollNumber,
            department: clean.department,
            semester: clean.semester,
            phone: clean.phone,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
        const updated: UserProfile = {
          ...profile,
          ...clean,
        };
        setProfile(updated);
        return updated;
      }

      const role = computedIsAdmin || isAdminDoc ? 'admin' : 'student';
      const newProfile: UserProfile = {
        uid: user.uid,
        email: user.email,
        displayName: clean.displayName,
        role,
        rollNumber: clean.rollNumber,
        department: clean.department,
        semester: clean.semester,
        phone: clean.phone,
      };

      try {
        await setDoc(docRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }

      setProfile(newProfile);
      return newProfile;
    },
    [user, emailVerified, profile, isAdminDoc],
  );

  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfileAndRole(user);
    }
  }, [user, fetchProfileAndRole]);

  const isAdmin = Boolean(
    user &&
      emailVerified &&
      (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() ||
        isAdminDoc ||
        profile?.role === 'admin'),
  );

  const needsProfile = Boolean(user && authReady && emailVerified && !profile);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        emailVerified,
        isAdmin,
        needsProfile,
        loginWithGoogle,
        loginWithEmail,
        signupWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        reloadVerificationStatus,
        logout,
        saveUserProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
