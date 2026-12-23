-- =============================================================================
-- DeptPay Migration 003: Multi-Tenant Architecture
-- This file updates the database to support multiple classes/departments.
-- Run this AFTER 002_security_hardening.sql.
-- =============================================================================

-- 1. Create the Classes table
CREATE TABLE IF NOT EXISTS public.classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT UNIQUE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create the Profiles table (links Rep auth user to a class)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    class_id UUID REFERENCES public.classes(id),
    role TEXT DEFAULT 'rep'
);

-- 3. Add class_id to campaigns and submissions
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE;

-- 4. Update the RLS Helper Function
DROP FUNCTION IF EXISTS public.is_rep() CASCADE;
CREATE OR REPLACE FUNCTION public.is_rep_for_class(target_class_id UUID)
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
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_rep_for_class(UUID) TO anon, authenticated;

-- 5. Drop the old Day 1 RLS policies
DROP POLICY IF EXISTS "Allow authenticated users full access to campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Allow public to read submissions" ON public.submissions;
DROP POLICY IF EXISTS "Allow authenticated users to update submissions" ON public.submissions;
DROP POLICY IF EXISTS "Allow authenticated users to delete submissions" ON public.submissions;
DROP POLICY IF EXISTS "Reps can read all campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Reps can create campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Reps can update campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Reps can delete campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Reps can read all submissions" ON public.submissions;
DROP POLICY IF EXISTS "Reps can update submissions" ON public.submissions;
DROP POLICY IF EXISTS "Reps can delete submissions" ON public.submissions;

-- 6. Create the strict, class-aware RLS Policies

-- Campaigns: Students can read active campaigns (regardless of class)
CREATE POLICY "Anyone can read active campaigns"
ON public.campaigns FOR SELECT
TO anon, authenticated
USING (is_active = true);

-- Campaigns: Reps can only read/write their OWN class campaigns
CREATE POLICY "Reps can read their own campaigns"
ON public.campaigns FOR SELECT
TO authenticated
USING (public.is_rep_for_class(class_id));

CREATE POLICY "Reps can create campaigns for their class"
ON public.campaigns FOR INSERT
TO authenticated
WITH CHECK (public.is_rep_for_class(class_id));

CREATE POLICY "Reps can update their own campaigns"
ON public.campaigns FOR UPDATE
TO authenticated
USING (public.is_rep_for_class(class_id));

CREATE POLICY "Reps can delete their own campaigns"
ON public.campaigns FOR DELETE
TO authenticated
USING (public.is_rep_for_class(class_id));

-- Submissions: Reps can only read/update/delete submissions for their OWN class
CREATE POLICY "Reps can read their own class submissions"
ON public.submissions FOR SELECT
TO authenticated
USING (public.is_rep_for_class(class_id));

CREATE POLICY "Reps can update their own class submissions"
ON public.submissions FOR UPDATE
TO authenticated
USING (public.is_rep_for_class(class_id));

CREATE POLICY "Reps can delete their own class submissions"
ON public.submissions FOR DELETE
TO authenticated
USING (public.is_rep_for_class(class_id));

-- 7. Update the Track Status RPC (requires class_id)
DROP FUNCTION IF EXISTS public.get_my_submissions(TEXT);
CREATE OR REPLACE FUNCTION public.get_my_submissions(p_matric TEXT, p_class_id UUID)
RETURNS SETOF public.submissions
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT *
  FROM public.submissions
  WHERE lower(trim(matric_number)) = lower(trim(p_matric))
  AND class_id = p_class_id
  ORDER BY created_at DESC;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_submissions(TEXT, UUID) TO anon, authenticated;

-- 8. Add the collected_at column for the Distribution feature
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS collected_at TIMESTAMPTZ;