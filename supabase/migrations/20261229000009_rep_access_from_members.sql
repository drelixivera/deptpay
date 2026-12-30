-- Reps now get their class access from class_members instead of profiles.
create or replace function public.is_rep_for_class(target_class_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public, auth
as $$
  select exists (
    select 1 from public.class_members
    where user_id = auth.uid()
      and class_id = target_class_id
  );
$$;
