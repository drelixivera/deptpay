-- =============================================================================
-- DeptPay Migration 004: Per-Rep Accounts & Campaign Ownership Isolation
-- Run this AFTER 003_multi_tenant.sql.
-- =============================================================================

-- 1. Add full_name to profiles so Head Reps can pick reps by name in the UI
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS full_name TEXT;

-- Ensure RLS is enabled on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

-- 2. Add assigned_rep_id to campaigns
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS assigned_rep_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_campaigns_assigned_rep_id
  ON public.campaigns(assigned_rep_id);

-- 3. Helper functions for role-aware RLS
CREATE OR REPLACE FUNCTION public.is_head_rep_for_class(target_class_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND class_id = target_class_id
      AND role IN ('head_rep', 'admin')
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_head_rep_for_class(UUID) TO authenticated;

-- Head reps can read all rep profiles in their class (to populate the assign dropdown)
DROP POLICY IF EXISTS "Head reps can read class profiles" ON public.profiles;
CREATE POLICY "Head reps can read class profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.is_head_rep_for_class(class_id));

CREATE OR REPLACE FUNCTION public.can_manage_campaign(target_campaign_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.campaigns c
    JOIN public.profiles p ON p.id = auth.uid()
    WHERE c.id = target_campaign_id
      AND c.class_id = p.class_id
      AND (
        p.role IN ('head_rep', 'admin')
        OR c.assigned_rep_id = auth.uid()
      )
  );
$$;

GRANT EXECUTE ON FUNCTION public.can_manage_campaign(UUID) TO authenticated;

-- 4. Tighten campaigns write policies to Head Rep only
DROP POLICY IF EXISTS "Reps can create campaigns for their class" ON public.campaigns;
DROP POLICY IF EXISTS "Reps can update their own campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Reps can delete their own campaigns" ON public.campaigns;

CREATE POLICY "Head reps can create campaigns for their class"
ON public.campaigns FOR INSERT
TO authenticated
WITH CHECK (public.is_head_rep_for_class(class_id));

CREATE POLICY "Head reps can update their class campaigns"
ON public.campaigns FOR UPDATE
TO authenticated
USING (public.is_head_rep_for_class(class_id));

CREATE POLICY "Head reps can delete their class campaigns"
ON public.campaigns FOR DELETE
TO authenticated
USING (public.is_head_rep_for_class(class_id));

-- 5. Tighten submissions policies to campaign-level ownership
DROP POLICY IF EXISTS "Reps can read their own class submissions" ON public.submissions;
DROP POLICY IF EXISTS "Reps can update their own class submissions" ON public.submissions;
DROP POLICY IF EXISTS "Reps can delete their own class submissions" ON public.submissions;

CREATE POLICY "Assigned reps and head reps can read campaign submissions"
ON public.submissions FOR SELECT
TO authenticated
USING (public.can_manage_campaign(campaign_id));

CREATE POLICY "Assigned reps and head reps can update campaign submissions"
ON public.submissions FOR UPDATE
TO authenticated
USING (public.can_manage_campaign(campaign_id));

CREATE POLICY "Head reps can delete class submissions"
ON public.submissions FOR DELETE
TO authenticated
USING (public.is_head_rep_for_class(class_id));

-- =============================================================================
-- POST-MIGRATION STEP (Run once in Supabase SQL Editor for your Head Rep account):
-- UPDATE public.profiles
--   SET role = 'head_rep', full_name = 'Your Name'
--   WHERE id = '<YOUR_SUPABASE_AUTH_USER_UUID>';
-- =============================================================================
