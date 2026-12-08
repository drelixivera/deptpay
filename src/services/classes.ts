import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { ClassInfo } from '../types';

export async function getClasses(): Promise<ClassInfo[]> {
  if (!isSupabaseConfigured) {
    return [
      {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Chemical Engineering • 300L',
        slug: 'che-300l',
        created_at: new Date().toISOString(),
      },
    ];
  }

  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw error;
  return data || [];
}
