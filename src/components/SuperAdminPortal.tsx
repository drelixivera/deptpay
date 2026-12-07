import React, { useEffect, useState } from 'react';
import { CheckCircle2, Image, LogOut, ShieldCheck, UserRound, X } from 'lucide-react';
import type { Profile } from '../types';
import {
  approveRepApplication,
  getCurrentRepProfile,
  getPendingRepApplications,
  rejectRepApplication,
  signInRep,
  signOutRep,
} from '../lib/api';
import { isSupabaseConfigured, isSuperAdminEmail, supabase } from '../lib/supabase';

export const SuperAdminPortal: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [applications, setApplications] = useState<Profile[]>([]);
  const [selected, setSelected] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState(false);

  const loadApplications = async () => {
    setLoading(true);
    try {
      setApplications(await getPendingRepApplications());
    } catch (err: any) {
      setError(err?.message || 'Could not load applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getUser()
      .then(async ({ data }) => {
        const user = data.user;
        if (!user || !isSuperAdminEmail(user.email)) {
          setProfile(null);
          return;
        }
        const currentProfile = await getCurrentRepProfile();
        setProfile(currentProfile?.role === 'super_admin'
          ? currentProfile
          : { id: user.id, class_id: '', role: 'super_admin', approval_status: 'approved', created_at: user.created_at });
        void loadApplications();
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const handleActualLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoggingIn(true);
    setError('');
    try {
      await signInRep(email.trim(), password);
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user || !isSuperAdminEmail(user.email)) {
        await signOutRep();
        throw new Error('This account is not authorized for the admin panel.');
      }
      const currentProfile = await getCurrentRepProfile();
      setProfile(currentProfile?.role === 'super_admin'
        ? currentProfile
        : { id: user.id, class_id: '', role: 'super_admin', approval_status: 'approved', created_at: user.created_at });
      await loadApplications();
    } catch (err: any) {
      setError(err?.message || 'Sign-in failed.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleApprove = async (application: Profile) => {
    setLoading(true);
    setError('');
    try {
      await approveRepApplication(application.id);
      setApplications((current) => current.filter((item) => item.id !== application.id));
      setSelected(null);
    } catch (err: any) {
      setError(err?.message || 'Could not approve this application.');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selected || !rejectReason.trim()) {
      setError('Add a rejection reason before continuing.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await rejectRepApplication(selected.id, rejectReason.trim());
      setApplications((current) => current.filter((item) => item.id !== selected.id));
      setSelected(null);
      setRejectReason('');
      setShowReject(false);
    } catch (err: any) {
      setError(err?.message || 'Could not reject this application.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOutRep();
    setProfile(null);
  };

  if (authLoading) {
    return <div className="min-h-[70vh] flex items-center justify-center"><div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <ShieldCheck className="w-12 h-12 mx-auto text-slate-400 mb-4" />
        <h1 className="text-xl font-black text-slate-900">Admin panel unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">Configure Supabase and run the approval migration before using this route.</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
        <form onSubmit={handleActualLogin} className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <ShieldCheck className="w-10 h-10 text-slate-900 mb-4" />
          <h1 className="text-xl font-black text-slate-900">Super Admin</h1>
          <p className="text-sm text-slate-500 mt-1 mb-6">Sign in to review class rep applications.</p>
          <div className="space-y-3">
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Admin email" className="w-full p-3 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-slate-900" />
            <input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" className="w-full p-3 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-slate-900" />
          </div>
          {error && <p className="mt-3 text-xs font-semibold text-rose-600">{error}</p>}
          <button type="submit" disabled={loggingIn} className="mt-5 w-full py-3 bg-slate-900 text-white text-sm font-bold rounded-xl disabled:opacity-50">
            {loggingIn ? 'Signing in...' : 'Open Admin Panel'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">DeptPay</p>
          <h1 className="text-2xl font-black text-slate-900">Class Rep Approvals</h1>
        </div>
        <button onClick={handleLogout} className="inline-flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50">
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-rose-50 text-rose-700 text-sm font-semibold">{error}</div>}

      {loading && applications.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-400">Loading applications...</div>
      ) : applications.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-2xl py-16 text-center">
          <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-600 mb-3" />
          <p className="font-bold text-slate-900">No applications waiting</p>
          <p className="text-sm text-slate-500 mt-1">New class rep sign-ups will appear here.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {applications.map((application) => (
            <button key={application.id} onClick={() => setSelected(application)} className="text-left bg-white border border-slate-200 rounded-2xl p-4 hover:border-slate-400 transition-colors">
              <div className="flex items-center gap-3">
                {application.profile_picture_url ? (
                  <img src={application.profile_picture_url} alt="Profile" className="w-14 h-14 rounded-xl object-cover bg-slate-100" />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center"><UserRound className="w-6 h-6 text-slate-400" /></div>
                )}
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{application.full_name}</p>
                  <p className="text-xs font-mono text-slate-500 mt-0.5">{application.matric_number}</p>
                  <p className="text-xs text-slate-500 mt-1 truncate">{application.class?.name || 'Class pending'}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 p-3 sm:p-6 flex items-center justify-center">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 z-10 flex items-center justify-between p-4 border-b border-slate-100 bg-white">
              <h2 className="font-black text-slate-900">Application Details</h2>
              <button onClick={() => { setSelected(null); setShowReject(false); setRejectReason(''); }} className="p-2 rounded-full bg-slate-100"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid md:grid-cols-[220px_1fr] gap-5 p-5">
              <div>
                {selected.profile_picture_url ? <img src={selected.profile_picture_url} alt="Applicant" className="w-full aspect-square object-cover rounded-xl border border-slate-200" /> : <div className="aspect-square rounded-xl bg-slate-100 flex items-center justify-center"><UserRound className="w-10 h-10 text-slate-400" /></div>}
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div><p className="text-xs text-slate-400 font-bold">Full name</p><p className="font-bold text-slate-900 mt-1">{selected.full_name}</p></div>
                <div><p className="text-xs text-slate-400 font-bold">Matric number</p><p className="font-mono font-bold text-slate-900 mt-1">{selected.matric_number}</p></div>
                <div><p className="text-xs text-slate-400 font-bold">Phone</p><p className="font-bold text-slate-900 mt-1">{selected.phone_number || 'Not provided'}</p></div>
                <div><p className="text-xs text-slate-400 font-bold">Class</p><p className="font-bold text-slate-900 mt-1">{selected.class?.name || 'Not provided'}</p></div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-400 font-bold mb-2">Student ID card</p>
                  {selected.id_card_url ? <a href={selected.id_card_url} target="_blank" rel="noreferrer" className="block"><img src={selected.id_card_url} alt="Student ID" className="w-full max-h-72 object-contain rounded-xl border border-slate-200 bg-slate-50" /></a> : <div className="h-32 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400"><Image className="w-6 h-6" /></div>}
                </div>
              </div>
            </div>

            {showReject && (
              <div className="px-5 pb-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">Rejection reason</label>
                <textarea value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} rows={3} className="w-full border border-slate-300 rounded-xl p-3 text-sm" placeholder="Explain why this application was rejected" />
              </div>
            )}

            <div className="sticky bottom-0 flex gap-2 p-4 border-t border-slate-100 bg-white">
              {showReject ? (
                <>
                  <button onClick={() => setShowReject(false)} className="flex-1 py-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-600">Cancel</button>
                  <button onClick={handleReject} disabled={loading} className="flex-1 py-3 rounded-xl bg-rose-600 text-white text-sm font-bold disabled:opacity-50">Reject Application</button>
                </>
              ) : (
                <>
                  <button onClick={() => setShowReject(true)} className="flex-1 py-3 rounded-xl border border-rose-200 text-rose-700 text-sm font-bold">Reject</button>
                  <button onClick={() => handleApprove(selected)} disabled={loading} className="flex-1 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold disabled:opacity-50">Approve Rep</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
