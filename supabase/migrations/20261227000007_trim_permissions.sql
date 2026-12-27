-- Remove the abandoned invite-code experiment (table is empty and unused).
drop function if exists public.claim_invite_code(text);
drop table if exists public.invite_codes;

-- profiles: reps only need to read their own row (the RLS policy limits which one).
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;