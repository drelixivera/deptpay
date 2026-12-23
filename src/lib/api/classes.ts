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
