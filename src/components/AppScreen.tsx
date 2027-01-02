import React, { useState, useEffect, lazy, Suspense } from 'react';
import { getCurrentRep, getCurrentRepProfile, signOutRep } from '../lib/api';
import type { Profile } from '../types';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { evaluateAppScreenState } from '../lib/authGuards';
import { NoClassView } from './NoClassView';
import { PendingClassView } from './PendingClassView';
import { OtherStatusView } from './OtherStatusView';
import { CreateClassView } from './CreateClassView';

const AdminPortal = lazy(() => import('./AdminPortal').then(m => ({ default: m.AdminPortal })));

export const AppScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [viewMode, setViewMode] = useState<'main' | 'create_class'>('main');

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
        setError(err instanceof Error ? err.message : 'Failed to load account details.');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadData();
    return () => { mounted = false; };
  }, [navigate, retryCount]);

  const screenState = evaluateAppScreenState({ loading, error, isAuthenticated, profile });

  if (screenState === 'loading') {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (screenState === 'error') {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full space-y-4">
          <div className="w-14 h-14 bg-rose-100 text-rose-700 rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Unable to load session</h2>
          <p className="text-xs text-slate-500">{error}</p>
          <div className="flex gap-2">
            <button
              onClick={() => { setLoading(true); setError(null); setRetryCount((c) => c + 1); }}
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Retry
            </button>
            <button
              onClick={async () => { await signOutRep(); navigate('/login', { replace: true }); }}
              className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screenState === 'login') return null;

  if (viewMode === 'create_class') {
    return (
      <CreateClassView
        onBack={() => setViewMode('main')}
        onCreated={() => {
          setViewMode('main');
          setRetryCount((c) => c + 1);
        }}
      />
    );
  }

  if (screenState === 'no_class') {
    return (
      <NoClassView
        onCreateClass={() => setViewMode('create_class')}
        onJoinCode={() => alert('Join with code feature is coming soon.')}
        onSignOut={async () => { await signOutRep(); navigate('/login', { replace: true }); }}
      />
    );
  }

  if (screenState === 'pending') {
    return (
      <PendingClassView
        classNameOrSlug={profile?.class_name || profile?.class_slug}
        onCheckStatus={() => setRetryCount((c) => c + 1)}
        onSignOut={async () => { await signOutRep(); navigate('/login', { replace: true }); }}
      />
    );
  }

  if (screenState === 'other_status') {
    return (
      <OtherStatusView
        status={profile?.class_status}
        onSignOut={async () => { await signOutRep(); navigate('/login', { replace: true }); }}
      />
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


