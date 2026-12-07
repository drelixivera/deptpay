import { supabase, isSupabaseConfigured, isSuperAdminEmail } from './supabase';
import type { Campaign, Submission, SubmissionStatus, Profile, ClassInfo } from '../types';
import { INITIAL_CAMPAIGNS, INITIAL_SUBMISSIONS } from './mockData';

const LOCAL_STORAGE_KEY_CAMPAIGNS = 'deptpay_campaigns_v1';
const LOCAL_STORAGE_KEY_SUBMISSIONS = 'deptpay_submissions_v1';
const LOCAL_STORAGE_KEY_REP_APPLICATIONS = 'deptpay_rep_applications_v1';

// -----------------------------------------------------------------------------
// Normalization
// -----------------------------------------------------------------------------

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

// -----------------------------------------------------------------------------
// Auth (rep only)
// -----------------------------------------------------------------------------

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

export async function signOutRep() {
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

export async function getClasses(): Promise<ClassInfo[]> {
  if (!isSupabaseConfigured) {
    return [{ id: '11111111-1111-1111-1111-111111111111', name: 'Chemical Engineering • 300L', slug: 'che-300l', created_at: new Date().toISOString() }];
  }

  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw error;
  return data || [];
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

// -----------------------------------------------------------------------------
// Demo-mode (localStorage) helpers
// -----------------------------------------------------------------------------

function getLocalCampaigns(): Campaign[] {
  const data = localStorage.getItem(LOCAL_STORAGE_KEY_CAMPAIGNS);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_KEY_CAMPAIGNS, JSON.stringify(INITIAL_CAMPAIGNS));
    return INITIAL_CAMPAIGNS;
  }
  return JSON.parse(data);
}

function getLocalSubmissions(): Submission[] {
  const data = localStorage.getItem(LOCAL_STORAGE_KEY_SUBMISSIONS);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_KEY_SUBMISSIONS, JSON.stringify(INITIAL_SUBMISSIONS));
    return INITIAL_SUBMISSIONS;
  }
  return JSON.parse(data);
}

function saveLocalSubmissions(subs: Submission[]) {
  localStorage.setItem(LOCAL_STORAGE_KEY_SUBMISSIONS, JSON.stringify(subs));
}

function saveLocalCampaigns(camps: Campaign[]) {
  localStorage.setItem(LOCAL_STORAGE_KEY_CAMPAIGNS, JSON.stringify(camps));
}

// -----------------------------------------------------------------------------
// Campaigns
// -----------------------------------------------------------------------------

export async function getCampaigns(classId?: string): Promise<Campaign[]> {
  if (!isSupabaseConfigured) {
    return getLocalCampaigns();
  }
  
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
  if (!isSupabaseConfigured) {
    const newCamp: Campaign = {
      ...campaign,
      id: 'camp-' + Date.now(),
      created_at: new Date().toISOString(),
    };
    const current = getLocalCampaigns();
    saveLocalCampaigns([newCamp, ...current]);
    return newCamp;
  }

  const { data, error } = await supabase
    .from('campaigns')
    .insert([campaign])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function toggleCampaignStatus(id: string, is_active: boolean): Promise<void> {
  if (!isSupabaseConfigured) {
    const list = getLocalCampaigns().map(c => (c.id === id ? { ...c, is_active } : c));
    saveLocalCampaigns(list);
    return;
  }
  const { error } = await supabase
    .from('campaigns')
    .update({ is_active })
    .eq('id', id);

  if (error) throw error;
}

export async function deleteCampaign(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    const list = getLocalCampaigns().filter(c => c.id !== id);
    saveLocalCampaigns(list);
    const subs = getLocalSubmissions().filter(s => s.campaign_id !== id);
    saveLocalSubmissions(subs);
    return;
  }
  
  const { error } = await supabase
    .from('campaigns')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// -----------------------------------------------------------------------------
// Submissions — reading
// -----------------------------------------------------------------------------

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
    p_class_id: classId, // <-- Must pass this!
  });

  if (error) throw error;

  const camps = await getCampaigns(classId);
  const campMap = new Map(camps.map(c => [c.id, c]));

  return (data || []).map((s: Submission) => ({
    ...s,
    campaign: campMap.get(s.campaign_id),
  }));
}

// Kept as a thin alias so StudentPortal's existing import keeps working.
export async function getSubmissionsByMatric(matric: string, classId: string): Promise<Submission[]> {
  return getMySubmissions(matric, classId);
}

// Rep-facing: fetch all submissions (or one campaign's worth).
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
    query = query.eq('class_id', classId); // <-- Enforce class ID
  }

  if (campaignId && campaignId !== 'all') {
    query = query.eq('campaign_id', campaignId);
  }

    const { data, error } = await query;
  if (error) {
    console.error('Error fetching submissions from Supabase:', error);
    // REMOVED the fallback to getLocalSubmissions().
    throw new Error('Could not load submissions. Please check your internet connection.');
  }
  return data || [];
}

// -----------------------------------------------------------------------------
// Submissions — writing
// -----------------------------------------------------------------------------

export async function submitReceipt(
  campaignId: string,
  classId: string, // <-- NEW PARAMETER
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
      class_id: classId, // <-- ADDED FOR DEMO MODE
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
        class_id: classId, // <-- ADDED FOR LIVE SUPABASE
        full_name: fullName.trim(),
        matric_number: cleanMatric,
        phone_number: phoneNumber.trim(),
        receipt_url: receiptUrl,
        status: 'pending',
      },
    ]);

  if (insertError) {
    // Clean up uploaded file from storage if insert fails to avoid storage orphans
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
//-----------------------------------------------
// Function to mark a submission as collected
//-----------------------------------------------
export async function markAsCollected(submissionId: string): Promise<void> {
  if (!isSupabaseConfigured) return;

  const { error } = await supabase
    .from('submissions')
    .update({ collected_at: new Date().toISOString() })
    .eq('id', submissionId);

  if (error) throw error;
}
