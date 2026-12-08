import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Profile } from '../types';
import { LOCAL_STORAGE_KEY_REP_APPLICATIONS } from './demoStorage';

export async function getPendingRepApplications(): Promise<Profile[]> {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_REP_APPLICATIONS);
    return raw ? JSON.parse(raw) : [];
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*, class:classes(*)')
    .eq('approval_status', 'pending')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function approveRepApplication(profileId: string): Promise<void> {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_REP_APPLICATIONS);
    const applications: Profile[] = raw ? JSON.parse(raw) : [];
    const updated = applications.map((profile) =>
      profile.id === profileId
        ? { ...profile, role: 'rep', approval_status: 'approved' as const, reviewed_at: new Date().toISOString() }
        : profile
    );
    localStorage.setItem(LOCAL_STORAGE_KEY_REP_APPLICATIONS, JSON.stringify(updated));
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase
    .from('profiles')
    .update({
      role: 'rep',
      approval_status: 'approved',
      rejection_reason: null,
      reviewed_at: new Date().toISOString(),
      reviewed_by: user?.id ?? null,
    })
    .eq('id', profileId);

  if (error) throw error;
}

export async function rejectRepApplication(profileId: string, reason: string): Promise<void> {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_REP_APPLICATIONS);
    const applications: Profile[] = raw ? JSON.parse(raw) : [];
    const updated = applications.map((profile) =>
      profile.id === profileId
        ? { ...profile, approval_status: 'rejected' as const, rejection_reason: reason, reviewed_at: new Date().toISOString() }
        : profile
    );
    localStorage.setItem(LOCAL_STORAGE_KEY_REP_APPLICATIONS, JSON.stringify(updated));
    return;
  }

  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase
    .from('profiles')
    .update({
      approval_status: 'rejected',
      rejection_reason: reason,
      reviewed_at: new Date().toISOString(),
      reviewed_by: user?.id ?? null,
    })
    .eq('id', profileId);

  if (error) throw error;
}
