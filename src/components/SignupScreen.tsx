import { useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { signUpRep } from '../lib/api';

interface SignupScreenProps {
  onSuccess?: () => void;
}

export const SignupScreen = ({ onSuccess }: SignupScreenProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [signingUp, setSigningUp] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!navigator.onLine) {
      setError('Network error. You are currently offline.');
      return;
    }

    setSigningUp(true);
    try {
      await signUpRep(email.trim(), password);
      setSuccessMsg('Signup successful! Please check your email to confirm your account.');
      if (onSuccess) onSuccess();
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message || 'Failed to sign up. Please try again.');
    } finally {
      setSigningUp(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full animate-in zoom-in-95">
        <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xs">
          <UserPlus className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Class Rep Sign Up</h2>
        <p className="text-xs text-slate-500 mt-1">
          Create a class representative account to manage collections and receipts.
        </p>

        {successMsg ? (
          <div className="mt-6 space-y-4">
            <p className="text-xs text-emerald-700 font-semibold bg-emerald-50 p-4 rounded-xl border border-emerald-200">
              {successMsg}
            </p>
            <Link
              to="/login"
              className="block w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors shadow-xs text-center"
            >
              Proceed to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-3 text-left">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mail@example.com"
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-base sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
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
              disabled={signingUp}
              className="w-full py-3.5 bg-emerald-600 active:bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {signingUp ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
          <span>Already have an account?</span>
          <Link to="/login" className="text-emerald-600 font-bold hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
