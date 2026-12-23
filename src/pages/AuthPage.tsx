import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { useToast } from '../components/ToastProvider';
import { useAuth } from '../context/AuthContext';
import {
  HERO_CAFE_IMAGE,
  SEMESTER_OPTIONS,
  UNIVERSITY_DEPARTMENTS,
} from '../data/campusData';
import { getFriendlyFirestoreError } from '../lib/firebase';
import type { PageRoute } from '../types';

interface AuthPageProps {
  mode: 'login' | 'signup';
  onNavigate: (route: PageRoute) => void;
}

export function AuthPage({ mode, onNavigate }: AuthPageProps) {
  const { user, profile, isAdmin, loginWithGoogle, logout, saveUserProfile } = useAuth();
  const { showToast } = useToast();

  const [signingIn, setSigningIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState(UNIVERSITY_DEPARTMENTS[0]);
  const [semester, setSemester] = useState(SEMESTER_OPTIONS[5]);
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setRollNumber(profile.rollNumber);
      setDepartment(profile.department);
      setSemester(profile.semester);
      setPhone(profile.phone);
    } else if (user?.displayName) {
      setDisplayName(user.displayName);
    }
  }, [profile, user]);

  const handleGoogleAuth = async () => {
    setFormError(null);
    setSigningIn(true);
    try {
      const loadedProfile = await loginWithGoogle();
      if (loadedProfile) {
        showToast(`Welcome back, ${loadedProfile.displayName}.`, 'success');
        onNavigate('home');
      } else {
        showToast('Account verified! Please complete your university profile below.', 'info');
        onNavigate('signup');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign-in was cancelled.';
      if (!message.includes('popup-closed-by-user')) {
        setFormError(getFriendlyFirestoreError(error));
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await saveUserProfile({
        displayName,
        rollNumber,
        department,
        semester,
        phone,
      });
      showToast(
        profile ? 'University profile updated.' : 'Signup complete! You are ready to order.',
        'success',
      );
      onNavigate(isAdmin ? 'admin' : 'home');
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : getFriendlyFirestoreError(error),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-[#FFFDF9] border border-[#E5DACD] rounded-2xl overflow-hidden">
        {/* Visual Editorial Side Panel */}
        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-[540px] bg-[#261C15]">
          <img
            src={HERO_CAFE_IMAGE}
            alt="Sri Sai University Palampur canteen dining area"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top absolute inset-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#261C15]/90 via-[#261C15]/45 to-transparent" />
          <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-8 text-[#FAF6F0] space-y-2.5">
            <p className="text-xs text-[#FAF6F0]/80">Sri Sai University · Palampur</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-balance">
              One campus account for quicker breaks.
            </h2>
            <p className="text-sm text-[#FAF6F0]/85 leading-relaxed">
              Sign in securely to reserve dishes, generate pickup tokens, and follow kitchen status
              live from class.
            </p>
          </div>
        </div>

        {/* Interactive Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-6">
          {/* Login / Signup Switcher */}
          <div className="flex items-center gap-1 p-1 bg-[#F2EAE0] rounded-lg w-fit">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                onNavigate('login');
              }}
              className={`px-5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#FFFDF9] text-[#261C15] shadow-xs'
                  : 'text-[#6B5B4E] hover:text-[#261C15]'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                onNavigate('signup');
              }}
              className={`px-5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#FFFDF9] text-[#261C15] shadow-xs'
                  : 'text-[#6B5B4E] hover:text-[#261C15]'
              }`}
            >
              Sign Up
            </button>
          </div>

          {!user ? (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <h1 className="font-display text-3xl font-semibold text-[#261C15]">
                  {mode === 'login' ? 'Welcome back' : 'Create your campus account'}
                </h1>
                <p className="text-sm text-[#6B5B4E] leading-relaxed">
                  {mode === 'login'
                    ? 'Sign in with your verified Google account to access your pickup tokens and tray.'
                    : 'Verify your identity first using Google, then add your SSU Roll Number and course details.'}
                </p>
              </div>

              {formError && (
                <div className="px-4 py-3 text-sm text-[#B33A3A] bg-[#B33A3A]/5 border border-[#B33A3A]/25 rounded-lg">
                  {formError}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={() => void handleGoogleAuth()}
                className="w-full py-3.5 px-5 inline-flex items-center justify-center gap-3 text-sm font-medium bg-[#261C15] text-[#FAF6F0] rounded-lg hover:bg-[#3A2C22] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {signingIn
                    ? 'Opening secure sign-in...'
                    : mode === 'login'
                      ? 'Continue with Google'
                      : 'Verify & Sign Up with Google'}
                </span>
              </button>

              <p className="text-xs text-[#6B5B4E] leading-relaxed">
                By continuing, you agree to the SSU Canteen{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="text-[#261C15] underline underline-offset-4 hover:text-[#B8502F] cursor-pointer"
                >
                  Terms & Conditions
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="text-[#261C15] underline underline-offset-4 hover:text-[#B8502F] cursor-pointer"
                >
                  Privacy Policy
                </button>
                .
              </p>

              <div className="pt-4 border-t border-[#E5DACD] text-xs text-[#6B5B4E]">
                {mode === 'login' ? (
                  <span>
                    New to SSU Canteen?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('signup')}
                      className="font-medium text-[#B8502F] hover:underline cursor-pointer"
                    >
                      Register your student profile
                    </button>
                  </span>
                ) : (
                  <span>
                    Already registered?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="font-medium text-[#B8502F] hover:underline cursor-pointer"
                    >
                      Sign in here
                    </button>
                  </span>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleProfileSubmit(e)} className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#261C15]">
                    {profile ? 'Your Campus Profile' : 'Complete Your Signup'}
                  </h1>
                  <p className="text-xs text-[#6B5B4E] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2F6F4E] shrink-0" />
                    <span>Signed in as {user.email}</span>
                    {isAdmin && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#B8502F]">Admin</span>
                      </>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#6B5B4E] border border-[#E5DACD] rounded-lg hover:text-[#B33A3A] hover:border-[#B33A3A]/30 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>

              {formError && (
                <div className="px-4 py-3 text-sm text-[#B33A3A] bg-[#B33A3A]/5 border border-[#B33A3A]/25 rounded-lg">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label htmlFor="profile-name" className="block text-xs font-medium text-[#261C15]">
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Example: Sameer Sharma"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-roll" className="block text-xs font-medium text-[#261C15]">
                    University Roll No. / Staff ID
                  </label>
                  <input
                    id="profile-roll"
                    type="text"
                    required
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="SSU/BCA/23/042"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] font-mono focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-phone" className="block text-xs font-medium text-[#261C15]">
                    Phone Number
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98160 00000"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-dept" className="block text-xs font-medium text-[#261C15]">
                    Department / Course
                  </label>
                  <select
                    id="profile-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                  >
                    {UNIVERSITY_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-sem" className="block text-xs font-medium text-[#261C15]">
                    Semester / Role
                  </label>
                  <select
                    id="profile-sem"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#E5DACD] rounded-lg text-[#261C15] focus:outline-none focus:ring-2 focus:ring-[#B8502F]/25 focus:border-[#B8502F]"
                  >
                    {SEMESTER_OPTIONS.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 px-5 inline-flex items-center justify-center gap-2 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <span>
                  {saving
                    ? 'Saving Profile...'
                    : profile
                      ? 'Save Changes'
                      : 'Finish Signup & Start Ordering'}
                </span>
                {!saving && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
