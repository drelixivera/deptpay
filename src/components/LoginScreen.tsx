import { useState, type FormEvent } from 'react';
import { UserCog } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LoginScreenProps {
  // Signs the rep in. Should throw if the login fails.
  onLogin: (email: string, password: string) => Promise<void>;
}

export const LoginScreen = ({ onLogin }: LoginScreenProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!navigator.onLine) {
      setError('Network error. You are currently offline. Please check your internet connection.');
      return;
    }

    setLoggingIn(true);
    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message === 'Failed to fetch' || message.includes('fetch')) {
        setError('Network error. Please check your internet connection and try again.');
      } else {
        setError(message || 'Invalid email or password.');
      }
    } finally {
      setLoggingIn(false);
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
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder=""
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-base sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full py-3.5 bg-emerald-600 active:bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {loggingIn ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
          <Link to="/signup" className="text-emerald-600 font-bold hover:underline">
            Create account
          </Link>
          <Link to="/forgot-password" className="text-emerald-600 font-bold hover:underline">
            Forgot password?
          </Link>
        </div>
      </div>
    </div>
  );
};
