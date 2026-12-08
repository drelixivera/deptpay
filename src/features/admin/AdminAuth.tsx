import React, { useState } from 'react';
import { Clock, CheckCircle, UserCog } from 'lucide-react';
import type { ClassInfo } from '../../types';
import { signInRep, signUpRep } from '../../services/auth';

interface AdminAuthProps {
  classes: ClassInfo[];
  initialError?: string;
  isPendingApproval?: boolean;
  onAuthenticated: () => Promise<void> | void;
  onLogout?: () => void;
}

export const AdminAuth: React.FC<AdminAuthProps> = ({
  classes,
  initialError = '',
  isPendingApproval = false,
  onAuthenticated,
  onLogout,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState(initialError);
  const [loggingIn, setLoggingIn] = useState(false);

  const [signupClassId, setSignupClassId] = useState('');
  const [signupFullName, setSignupFullName] = useState('');
  const [signupMatric, setSignupMatric] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupProfilePicture, setSignupProfilePicture] = useState<File | null>(null);
  const [signupIdCard, setSignupIdCard] = useState<File | null>(null);
  const [signupLoading, setSignupLoading] = useState(false);
  const [signupComplete, setSignupComplete] = useState(false);

  if (isPendingApproval) {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-10">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xl max-w-md w-full text-center">
          <Clock className="w-10 h-10 mx-auto text-amber-500 mb-4" />
          <h2 className="text-xl font-black text-slate-900">Application Pending</h2>
          <p className="text-sm text-slate-500 mt-2">
            Your account can be used after an administrator approves your profile and student ID.
          </p>
          {onLogout && (
            <button onClick={onLogout} className="mt-6 text-xs font-bold text-slate-500 hover:text-slate-800">
              Sign out
            </button>
          )}
        </div>
      </div>
    );
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!navigator.onLine) {
      setLoginError('Network error. You are currently offline. Please check your internet connection.');
      return;
    }

    setLoggingIn(true);
    try {
      await signInRep(email.trim(), password);
      await onAuthenticated();
    } catch (err: any) {
      if (err.message === 'Failed to fetch' || err.message?.includes('fetch')) {
        setLoginError('Network error. Please check your internet connection and try again.');
      } else {
        setLoginError(err?.message || 'Invalid email or password.');
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSignup = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoginError('');

    if (!signupClassId) return setLoginError('Select your class.');
    if (!signupProfilePicture) return setLoginError('Upload your profile picture.');
    if (!signupIdCard) return setLoginError('Upload your student ID card.');

    setSignupLoading(true);
    try {
      await signUpRep({
        email: signupEmail.trim(),
        password: signupPassword,
        fullName: signupFullName,
        matricNumber: signupMatric,
        phoneNumber: signupPhone,
        classId: signupClassId,
        profilePicture: signupProfilePicture,
        idCard: signupIdCard,
      });
      setSignupComplete(true);
      setSignupPassword('');
    } catch (err: any) {
      setLoginError(err?.message || 'Could not submit your application.');
    } finally {
      setSignupLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full animate-in zoom-in-95">
        <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xs">
          <UserCog className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Class Rep Dashboard</h2>
        <p className="text-xs text-slate-500 mt-1">
          Sign in with the rep account to manage receipt verifications and class records.
        </p>

        <div className="mt-5 grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setLoginError('');
              setSignupComplete(false);
            }}
            className={`py-2 rounded-lg text-xs font-bold ${
              authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('signup');
              setLoginError('');
            }}
            className={`py-2 rounded-lg text-xs font-bold ${
              authMode === 'signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            Create Account
          </button>
        </div>

        {authMode === 'login' ? (
          <form onSubmit={handleLogin} className="mt-5 space-y-3 text-left">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="xxxxxxx@example.com"
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-base sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-base sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            {loginError && <p className="text-xs text-rose-600 font-semibold">{loginError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 bg-emerald-600 active:bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {loggingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : signupComplete ? (
          <div className="mt-5 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-left">
            <CheckCircle className="w-7 h-7 text-emerald-600 mb-2" />
            <h3 className="text-sm font-black text-slate-900">Application submitted</h3>
            <p className="text-xs text-slate-600 mt-1">
              An administrator will review your profile and student ID card. You can sign in after approval.
            </p>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setSignupComplete(false);
              }}
              className="mt-4 text-xs font-bold text-emerald-700"
            >
              Return to sign in
            </button>
          </div>
        ) : (
          <form onSubmit={handleSignup} className="mt-5 space-y-3 text-left max-h-[55vh] overflow-y-auto pr-1">
            <input
              type="text"
              required
              value={signupFullName}
              onChange={(e) => setSignupFullName(e.target.value)}
              placeholder="Full name"
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={signupMatric}
                onChange={(e) => setSignupMatric(e.target.value)}
                placeholder="Matric number"
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono"
              />
              <input
                type="tel"
                value={signupPhone}
                onChange={(e) => setSignupPhone(e.target.value)}
                placeholder="Phone number"
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <select
              required
              value={signupClassId}
              onChange={(e) => setSignupClassId(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm"
            >
              <option value="" disabled>
                Select class / department
              </option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <input
              type="email"
              required
              value={signupEmail}
              onChange={(e) => setSignupEmail(e.target.value)}
              placeholder="Email address"
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={signupPassword}
              onChange={(e) => setSignupPassword(e.target.value)}
              placeholder="Create password"
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm"
            />
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Profile picture</label>
              <input
                type="file"
                required
                accept="image/*"
                onChange={(e) => setSignupProfilePicture(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-500 file:mr-3 file:border-0 file:rounded-lg file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Student ID card</label>
              <input
                type="file"
                required
                accept="image/*,.pdf"
                onChange={(e) => setSignupIdCard(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-500 file:mr-3 file:border-0 file:rounded-lg file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-bold"
              />
            </div>
            {loginError && <p className="text-xs text-rose-600 font-semibold">{loginError}</p>}
            <button
              type="submit"
              disabled={signupLoading}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl disabled:opacity-50"
            >
              {signupLoading ? 'Submitting...' : 'Submit for Approval'}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-400">
          Authorized reps only
        </div>
      </div>
    </div>
  );
};
