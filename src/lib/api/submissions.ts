import { supabase, isSupabaseConfigured } from '../supabase';
import type { Submission, SubmissionStatus } from '../../types';
import { getLocalCampaigns, getLocalSubmissions, saveLocalSubmissions } from '../demoStore';
import { getCampaigns } from './campaigns';

// Collapse separators and whitespace so "20-4102", "20 / 4102", "20/4102"
// all become "20/4102". Used everywhere we touch a matric number.
export function normalizeMatric(matric: string): string {
  return matric
    .trim()
    .toUpperCase()
    .replace(/[\s\-_.]+/g, '/')
    .replace(/\/+/g, '/')
    .replace(/^\/|\/$/g, '');
}

// Student-facing: fetch only *this* matric's submissions via the RPC.
export async function getMySubmissions(matric: string, classId: string): Promise<Submission[]> {
  const normalized = normalizeMatric(matric);

  if (!isSupabaseConfigured) {
    const subs = getLocalSubmissions();
    const camps = getLocalCampaigns();
    const campMap = new Map(camps.map(c => [c.id, c]));

    return subs
      .filter(s => normalizeMatric(s.matric_number) === normalized)
      .map(s => ({ ...s, campaign: campMap.get(s.campaign_id) }));
  }

  const { data, error } = await supabase.rpc('get_my_submissions', {
    p_matric: normalized,
    p_class_id: classId,
  });

  if (error) throw error;

  const camps = await getCampaigns(classId);
  const campMap = new Map(camps.map(c => [c.id, c]));

  return (data || []).map((s: Submission) => ({
    ...s,
    campaign: campMap.get(s.campaign_id),
  }));
}

export async function getSubmissionsByMatric(matric: string, classId: string): Promise<Submission[]> {
  return getMySubmissions(matric, classId);
}

export async function getSubmissions(campaignId?: string, classId?: string): Promise<Submission[]> {
  if (!isSupabaseConfigured) {
    const subs = getLocalSubmissions();
    const camps = getLocalCampaigns();
    const campMap = new Map(camps.map(c => [c.id, c]));

    let filtered = subs.map(s => ({
      ...s,
      campaign: campMap.get(s.campaign_id),
    }));

    if (campaignId && campaignId !== 'all') {
      filtered = filtered.filter(s => s.campaign_id === campaignId);
    }
    return filtered;
  }

  let query = supabase
    .from('submissions')
    .select(`
      *,
      campaign:campaigns(*)
    `)
    .order('created_at', { ascending: false });

  if (classId) {
    query = query.eq('class_id', classId);
  }

  if (campaignId && campaignId !== 'all') {
    query = query.eq('campaign_id', campaignId);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching submissions from Supabase:', error);
    throw new Error('Could not load submissions. Please check your internet connection.');
  }
  return data || [];
}

export async function submitReceipt(
  campaignId: string,
  classId: string,
  fullName: string,
  matricNumber: string,
  phoneNumber: string,
  receiptFile: File
): Promise<Submission> {
  const cleanMatric = normalizeMatric(matricNumber);

  const options = {
    maxSizeMB: 0.5,
    maxWidthOrHeight: 1400,
    useWebWorker: true,
  };
  let compressedFile = receiptFile;
  try {
    const imageCompression = (await import('browser-image-compression')).default;
    compressedFile = await imageCompression(receiptFile, options);
  } catch (err) {
    console.warn('Image compression skipped, uploading original:', err);
  }

  if (!isSupabaseConfigured) {
    const receiptUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(compressedFile);
    });

    const current = getLocalSubmissions();
    const existingActive = current.find(
      s => s.campaign_id === campaignId &&
           normalizeMatric(s.matric_number) === cleanMatric &&
           s.status !== 'rejected'
    );
    if (existingActive) {
      if (existingActive.status === 'approved') {
        throw new Error('A payment for this matric number has already been approved for this item.');
      } else {
        throw new Error('A receipt for this matric number is already pending verification under this item.');
      }
    }

    const newSub: Submission = {
      id: 'sub-' + Date.now(),
      class_id: classId,
      campaign_id: campaignId,
      full_name: fullName.trim(),
      matric_number: cleanMatric,
      phone_number: phoneNumber.trim(),
      receipt_url: receiptUrl,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    saveLocalSubmissions([newSub, ...current]);
    return newSub;
  }

  const fileExt = receiptFile.name.split('.').pop()?.toLowerCase() || 'jpg';
  const fileName = `${Date.now()}_${cleanMatric.replace(/[^a-zA-Z0-9]/g, '_')}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from('receipts')
    .upload(fileName, compressedFile);

  if (uploadError) {
    throw new Error(`Receipt upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from('receipts')
    .getPublicUrl(fileName);

  const receiptUrl = publicUrlData.publicUrl;

  const { error: insertError } = await supabase
    .from('submissions')
    .insert([
      {
        campaign_id: campaignId,
        class_id: classId,
        full_name: fullName.trim(),
        matric_number: cleanMatric,
        phone_number: phoneNumber.trim(),
        receipt_url: receiptUrl,
        status: 'pending',
      },
    ]);

  if (insertError) {
    await supabase.storage.from('receipts').remove([fileName]).catch(() => {});

    if (insertError.code === '23505') {
      throw new Error(
        'A submission for this matric number is already pending or approved under this item. Check your status in "Track Status".'
      );
    }
    throw insertError;
  }

  const created = await getMySubmissions(cleanMatric, classId);
  const match = created.find(s => s.receipt_url === receiptUrl);

  if (!match) {
    throw new Error(
      'Submission saved, but could not fetch it back. Use "Track Status" to confirm.'
    );
  }

  return match;
}

export async function updateSubmissionStatus(
  submissionId: string,
  status: SubmissionStatus,
  rejectionReason?: string
): Promise<void> {
  const reviewedAt = new Date().toISOString();

  if (!isSupabaseConfigured) {
    const list = getLocalSubmissions().map(s => {
      if (s.id === submissionId) {
        return {
          ...s,
          status,
          rejection_reason: status === 'rejected' ? rejectionReason : undefined,
          reviewed_at: reviewedAt,
        };
      }
      return s;
    });
    saveLocalSubmissions(list);
    return;
  }

  const { data: userData } = await supabase.auth.getUser();
  const reviewedBy = userData?.user?.id ?? null;

  const { error } = await supabase
    .from('submissions')
    .update({
      status,
      rejection_reason: status === 'rejected' ? rejectionReason : null,
      reviewed_at: reviewedAt,
      reviewed_by: reviewedBy,
    })
    .eq('id', submissionId);

  if (error) throw error;
}

export async function markAsCollected(submissionId: string): Promise<void> {
  if (!isSupabaseConfigured) return;

  const { error } = await supabase
    .from('submissions')
    .update({ collected_at: new Date().toISOString() })
    .eq('id', submissionId);

  if (error) throw error;
}

