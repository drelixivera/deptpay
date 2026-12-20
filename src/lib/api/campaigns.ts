import { supabase } from '../supabase';
import type { Campaign } from '../../types';

export async function getCampaigns(classId?: string): Promise<Campaign[]> {
  let query = supabase
    .from('campaigns')
    .select('*')
    .order('created_at', { ascending: false });

  // If a classId is provided, filter by it!
  if (classId) {
    query = query.eq('class_id', classId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching campaigns from Supabase:', error);
    throw new Error('Could not load campaigns. Please check your internet connection.');
  }
  return data || [];
}

export async function createCampaign(
  campaign: Omit<Campaign, 'id' | 'created_at'>
): Promise<Campaign> {
  const { data, error } = await supabase
    .from('campaigns')
    .insert([campaign])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCampaign(
  id: string,
  updates: Partial<Pick<Campaign,
    'title' | 'course_code' | 'description' | 'amount' |
    'bank_name' | 'account_number' | 'account_name'
  >>
): Promise<Campaign> {
  const { data, error } = await supabase
    .from('campaigns')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function toggleCampaignStatus(id: string, is_active: boolean): Promise<void> {
  const { error } = await supabase
    .from('campaigns')
    .update({ is_active })
    .eq('id', id);

  if (error) throw error;
}

export async function deleteCampaign(id: string): Promise<void> {
  const { error } = await supabase
    .from('campaigns')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

