import { supabase } from '../supabase';
import type { Submission, SubmissionStatus } from '../../types';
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

  // We create the id ourselves so we can find this exact row afterwards,
  // without needing the receipt URL back from the database.
  const submissionId = crypto.randomUUID();

  const { error: insertError } = await supabase
    .from('submissions')
    .insert([
      {
        id: submissionId,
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
  const match = created.find(s => s.id === submissionId);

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
  const { data, error } = await supabase
    .from('submissions')
    .update({ collected_at: new Date().toISOString() })
    .eq('id', submissionId)
    .is('collected_at', null)
    .select('id');

  if (error) throw error;

  if (!data || data.length === 0) {
    throw new Error('Could not mark as collected. It may already be collected, or you may not have permission.');
  }
}
