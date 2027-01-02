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
    .select('user_id, class_id, role, created_at, classes(id, status, name, slug, level, session)')
    .eq('user_id', user.id);

  if (error) {
    throw error;
  }
  if (!data || data.length === 0) return null;

  const memberships = data.map((m: any) => {
    const cls = Array.isArray(m.classes) ? m.classes[0] : m.classes;
    return {
      userId: m.user_id,
      classId: m.class_id,
      role: m.role,
      status: cls?.status || 'unknown',
      name: cls?.name || '',
      slug: cls?.slug || '',
      level: cls?.level,
      session: cls?.session,
    };
  });

  const getStatusPriority = (status: string) => {
    if (status === 'active') return 1;
    if (status === 'pending') return 2;
    return 3;
  };

  memberships.sort((a, b) => {
    const pA = getStatusPriority(a.status);
    const pB = getStatusPriority(b.status);
    if (pA !== pB) return pA - pB;
    const slugComp = a.slug.localeCompare(b.slug);
    if (slugComp !== 0) return slugComp;
    return a.classId.localeCompare(b.classId);
  });

  const chosen = memberships[0];

  const activeClasses = memberships.filter(m => m.status === 'active');
  if (activeClasses.length > 1) {
    console.warn(
      `User ${user.id} has ${activeClasses.length} active classes. Choosing active class ${chosen.classId} (${chosen.slug}) in stable order.`
    );
  }

  return {
    id: chosen.userId,
    class_id: chosen.classId,
    role: chosen.role,
    class_status: chosen.status,
    class_name: chosen.name,
    class_slug: chosen.slug,
    class_level: chosen.level,
    class_session: chosen.session,
  };
}

export async function signUpRep(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: window.location.origin + '/app',
    },
  });
  if (error) throw error;
  return data.user;
}

export async function forgotPassword(email: string) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + '/reset-password',
  });
  if (error) throw error;
  return data;
}

export async function resetPassword(newPassword: string) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) throw error;
  return data.user;
}

export async function isSuperAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_super_admin');
  if (error) {
    console.error('Error checking super admin:', error);
    return false;
  }
  return Boolean(data);
}
