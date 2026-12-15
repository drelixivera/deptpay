-- =============================================================================
-- DeptPay Migration 004: Self-Service Rep Signup (Invite Code) & Item Ownership
-- Run this AFTER 003_multi_tenant.sql.
-- =============================================================================

-- 1. Add invite_code to classes (unique per class, e.g. 'CHE300-REP26')
ALTER TABLE public.classes
  ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE;

-- 2. Add full_name to profiles & enable RLS
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS full_name TEXT;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

-- 3. Add created_by to campaigns so each rep owns the items they create
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_campaigns_created_by
  ON public.campaigns(created_by);

-- 4. Role & Ownership Helper Functions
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
        OR c.created_by = auth.uid()
      )
  );
$$;

GRANT EXECUTE ON FUNCTION public.can_manage_campaign(UUID) TO authenticated;

-- 5. Invite-Code Validation & Registration RPCs
CREATE OR REPLACE FUNCTION public.validate_invite_code(p_invite_code TEXT)
RETURNS TABLE(class_id UUID, class_name TEXT)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT id, name
  FROM public.classes
  WHERE invite_code IS NOT NULL
    AND upper(trim(invite_code)) = upper(trim(p_invite_code))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.validate_invite_code(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.complete_rep_registration(p_invite_code TEXT, p_full_name TEXT)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_class_id UUID;
  v_profile public.profiles;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated.';
  END IF;

  SELECT id INTO v_class_id
  FROM public.classes
  WHERE invite_code IS NOT NULL
    AND upper(trim(invite_code)) = upper(trim(p_invite_code))
  LIMIT 1;

  IF v_class_id IS NULL THEN
    RAISE EXCEPTION 'Invalid class invite code.';
  END IF;

  INSERT INTO public.profiles (id, class_id, role, full_name)
  VALUES (v_user_id, v_class_id, 'rep', NULLIF(trim(p_full_name), ''))
  ON CONFLICT (id) DO UPDATE
    SET class_id = EXCLUDED.class_id,
        full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name)
  RETURNING * INTO v_profile;

  RETURN v_profile;
END;
$$;

GRANT EXECUTE ON FUNCTION public.complete_rep_registration(TEXT, TEXT) TO authenticated;

-- 6. Tighten RLS Policies to Campaign Ownership (or Head Rep)
DROP POLICY IF EXISTS "Reps can create campaigns for their class" ON public.campaigns;
DROP POLICY IF EXISTS "Reps can update their own campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Reps can delete their own campaigns" ON public.campaigns;

CREATE POLICY "Reps can create campaigns for their class"
ON public.campaigns FOR INSERT
TO authenticated
WITH CHECK (
  public.is_rep_for_class(class_id)
  AND (created_by IS NULL OR created_by = auth.uid())
);

CREATE POLICY "Campaign owners and head reps can update campaigns"
ON public.campaigns FOR UPDATE
TO authenticated
USING (public.can_manage_campaign(id));

CREATE POLICY "Campaign owners and head reps can delete campaigns"
ON public.campaigns FOR DELETE
TO authenticated
USING (public.can_manage_campaign(id));

DROP POLICY IF EXISTS "Reps can read their own class submissions" ON public.submissions;
DROP POLICY IF EXISTS "Reps can update their own class submissions" ON public.submissions;
DROP POLICY IF EXISTS "Reps can delete their own class submissions" ON public.submissions;

CREATE POLICY "Campaign owners and head reps can read submissions"
ON public.submissions FOR SELECT
TO authenticated
USING (public.can_manage_campaign(campaign_id));

CREATE POLICY "Campaign owners and head reps can update submissions"
ON public.submissions FOR UPDATE
TO authenticated
USING (public.can_manage_campaign(campaign_id));

CREATE POLICY "Head reps can delete class submissions"
ON public.submissions FOR DELETE
TO authenticated
USING (public.is_head_rep_for_class(class_id));

-- =============================================================================
-- POST-MIGRATION STEPS (Run once in Supabase SQL Editor):
-- 1. Set your Head Rep role on your existing account:
--    UPDATE public.profiles SET role = 'head_rep', full_name = 'Your Name'
--    WHERE id = '<YOUR_SUPABASE_AUTH_USER_UUID>';
--
-- 2. Set an invite code for your class (e.g. CHE 300L):
--    UPDATE public.classes SET invite_code = 'CHE300-REP26'
--    WHERE slug = 'che-300l';
-- =============================================================================
