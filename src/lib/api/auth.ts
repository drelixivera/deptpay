import { supabase } from '../supabase';
import type { Profile } from '../../types';

export async function signInRep(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signOutRep() {
  await supabase.auth.signOut();
}

export async function getCurrentRep() {
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function getCurrentRepProfile(): Promise<Profile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('class_members')
    .select('user_id, class_id, role')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Error fetching rep profile:', error);
    return null;
  }
  if (!data) return null;

  return {
    id: data.user_id,
    class_id: data.class_id,
    role: data.role,
  };
}
