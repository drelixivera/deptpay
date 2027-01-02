import { supabase } from '../supabase';

export async function getClassName(classId: string): Promise<string | null> {
  if (!classId) return null;
  const { data, error } = await supabase
    .from('classes')
    .select('name')
    .eq('id', classId)
    .single();

  if (error || !data) {
    return null;
  }
  return data.name;
}

export async function getDepartments(): Promise<{ id: string; code: string; name: string }[]> {
  const { data, error } = await supabase
    .from('departments')
    .select('id, code, name')
    .order('name');

  if (error) throw error;
  return data || [];
}

