import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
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
  isAdmin: boolean;
  needsProfile: boolean;
  loginWithGoogle: () => Promise<UserProfile | null>;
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
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const fetchProfileAndRole = useCallback(async (firebaseUser: User) => {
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
    if (
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
    ) {
      adminFlag = true;
    } else if (firebaseUser.emailVerified) {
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
        setProfile(null);
        setIsAdminDoc(false);
        setAuthReady(true);
        return;
      }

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
    return fetchProfileAndRole(credential.user);
  }, [fetchProfileAndRole]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
    setIsAdminDoc(false);
  }, []);

  const saveUserProfile = useCallback(
    async (input: ProfileFormInput): Promise<UserProfile> => {
      if (!user || !user.email) {
        throw new Error('Please sign in first before saving your university profile.');
      }
      const clean = sanitizeProfileInput(input);
      const docRef = doc(db, 'users', user.uid);
      const path = `users/${user.uid}`;
      const computedIsAdmin =
        user.emailVerified &&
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
    [user, profile, isAdminDoc],
  );

  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfileAndRole(user);
    }
  }, [user, fetchProfileAndRole]);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() ||
        isAdminDoc ||
        profile?.role === 'admin'),
  );

  const needsProfile = Boolean(user && authReady && !profile);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        needsProfile,
        loginWithGoogle,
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
