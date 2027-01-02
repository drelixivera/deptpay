import { useState, useEffect, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { resetPassword } from '../lib/api';
import { supabase } from '../lib/supabase';

export const ResetPasswordScreen = () => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if recovery session or token exists in URL hash or Supabase session
    const checkSession = async () => {
      try {
        const hash = window.location.hash;
        if (hash.includes('error=') || (hash.includes('type=recovery') && hash.includes('error_description='))) {
          setIsExpired(true);
          setLoadingSession(false);
          return;
        }

        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
          // Check if there's a recovery event or if session cannot be established
          setIsExpired(true);
        }
      } catch {
        setIsExpired(true);
      } finally {
        setLoadingSession(false);
      }
    };

    checkSession();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!navigator.onLine) {
      setError('Network error. You are currently offline.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(password);
      setSuccessMsg('Password has been reset successfully!');
      setTimeout(() => {
        navigate('/app', { replace: true });
      }, 2000);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message.toLowerCase().includes('expired') || message.toLowerCase().includes('invalid') || message.toLowerCase().includes('token')) {
        setIsExpired(true);
      } else {
        setError(message || 'Failed to update password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingSession) {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full animate-in zoom-in-95">
        <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xs">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Set New Password</h2>

        {isExpired ? (
          <div className="mt-6 space-y-4">
            <p className="text-xs text-rose-700 font-semibold bg-rose-50 p-4 rounded-xl border border-rose-200">
              This password reset link has expired or is invalid. Please request a new one.
            </p>
            <Link
              to="/forgot-password"
              className="block w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors shadow-xs text-center"
            >
              Request New Reset Link
            </Link>
          </div>
        ) : successMsg ? (
          <div className="mt-6 space-y-4">
            <p className="text-xs text-emerald-700 font-semibold bg-emerald-50 p-4 rounded-xl border border-emerald-200">
              {successMsg}
            </p>
            <p className="text-xs text-slate-400">Redirecting to your dashboard...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-3 text-left">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-base sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-emerald-600 active:bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500">
          <Link to="/login" className="text-emerald-600 font-bold hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
