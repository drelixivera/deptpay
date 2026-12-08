import { supabase, isSupabaseConfigured, isSuperAdminEmail } from '../lib/supabase';
import type { Profile } from '../types';
import { normalizeMatric } from './demoStorage';

export async function signInRep(email: string, password: string) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;

  const profile = await getCurrentRepProfile();
  if (isSuperAdminEmail(data.user.email)) {
    return data.user;
  }
  if (profile?.approval_status === 'pending') {
    await supabase.auth.signOut();
    throw new Error('Your rep account is pending administrator approval.');
  }
  if (profile?.approval_status === 'rejected') {
    await supabase.auth.signOut();
    throw new Error(profile.rejection_reason || 'Your rep application was rejected.');
  }
  if (!profile || (profile.role !== 'rep' && profile.role !== 'super_admin')) {
    await supabase.auth.signOut();
    throw new Error('This account is not authorized as a class rep.');
  }

  return data.user;
}

export async function signOutRep(): Promise<void> {
  if (!isSupabaseConfigured) return;
  await supabase.auth.signOut();
}

export async function getCurrentRep() {
  if (!isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function getCurrentRepProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured) return null;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*, class:classes(*)')
    .eq('id', user.id)
    .single();

  if (error) {
    console.error('Error fetching rep profile:', error);
    return null;
  }
  return data;
}

export async function signUpRep(application: {
  email: string;
  password: string;
  fullName: string;
  matricNumber: string;
  phoneNumber: string;
  classId: string;
  profilePicture: File;
  idCard: File;
}): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error('Rep signup requires Supabase to be configured.');
  }

  const { data, error } = await supabase.auth.signUp({
    email: application.email,
    password: application.password,
  });
  if (error) throw error;
  if (!data.user) throw new Error('Could not create your account.');

  const userId = data.user.id;

  const uploadFile = async (file: File, kind: 'profile' | 'id-card') => {
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${userId}/${kind}-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from('rep-documents')
      .upload(path, file, { cacheControl: '3600', upsert: false });
    if (uploadError) throw uploadError;
    const { data: publicUrl } = supabase.storage.from('rep-documents').getPublicUrl(path);
    return publicUrl.publicUrl;
  };

  try {
    const [profilePictureUrl, idCardUrl] = await Promise.all([
      uploadFile(application.profilePicture, 'profile'),
      uploadFile(application.idCard, 'id-card'),
    ]);

    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        class_id: application.classId,
        role: 'rep',
        full_name: application.fullName.trim(),
        matric_number: normalizeMatric(application.matricNumber),
        phone_number: application.phoneNumber.trim(),
        profile_picture_url: profilePictureUrl,
        id_card_url: idCardUrl,
        approval_status: 'pending',
        created_at: new Date().toISOString(),
      });

    if (profileError) throw profileError;
  } catch (error) {
    await supabase.auth.signOut();
    throw error;
  }

  await supabase.auth.signOut();
}
