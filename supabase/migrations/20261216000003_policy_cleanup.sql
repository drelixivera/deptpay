-- 003 creates this policy without dropping it first; 002 already created it.
drop policy if exists "Anyone can read active campaigns" on public.campaigns;