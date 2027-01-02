import React, { useState, useEffect, lazy, Suspense } from 'react';
import { getCurrentRep, getCurrentRepProfile } from '../lib/api';
import type { Profile } from '../types';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, LogOut, AlertCircle, RotateCcw } from 'lucide-react';
import { signOutRep } from '../lib/api';

const AdminPortal = lazy(() => import('./AdminPortal').then(m => ({ default: m.AdminPortal })));

export const AppScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const user = await getCurrentRep();
        if (!mounted) return;
        if (!user) {
          setIsAuthenticated(false);
          navigate('/login', { replace: true });
          return;
        }
        setIsAuthenticated(true);
        const repProf = await getCurrentRepProfile();
        if (!mounted) return;
        setProfile(repProf);
      } catch (err) {
        if (!mounted) return;
        const msg = err instanceof Error ? err.message : 'Failed to load account details.';
        setError(msg);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, [navigate, retryCount]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full space-y-4">
          <div className="w-14 h-14 bg-rose-100 text-rose-700 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Unable to load session</h2>
          <p className="text-xs text-slate-500">{error}</p>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setLoading(true);
                setError(null);
                setRetryCount((c) => c + 1);
              }}
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Retry
            </button>
            <button
              onClick={async () => {
                await signOutRep();
                navigate('/login', { replace: true });
              }}
              className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // If signed in successfully but no class_members row
  if (!profile || !profile.class_id) {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full space-y-4">
          <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">No class yet</h2>
          <p className="text-xs text-slate-500">
            You are signed in, but your account is not associated with any class memberships yet.
          </p>
          <button
            onClick={async () => {
              await signOutRep();
              navigate('/login', { replace: true });
            }}
            className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={
      <div className="min-h-[60vh] flex items-center justify-center text-xs text-slate-400">
        <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    }>
      <AdminPortal />
    </Suspense>
  );
};

