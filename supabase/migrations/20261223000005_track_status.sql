-- Student-facing lookup by matric number. Returns only what a student needs:
-- no phone number and no receipt link.
drop function if exists public.get_my_submissions(text, uuid);

create or replace function public.get_my_submissions(p_matric text, p_class_id uuid)
returns table (
  id               uuid,
  class_id         uuid,
  campaign_id      uuid,
  full_name        text,
  matric_number    text,
  status           text,
  rejection_reason text,
  created_at       timestamptz,
  reviewed_at      timestamptz,
  collected_at     timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  select s.id, s.class_id, s.campaign_id, s.full_name, s.matric_number,
         s.status, s.rejection_reason, s.created_at, s.reviewed_at, s.collected_at
  from public.submissions s
  join public.classes c on c.id = s.class_id
  where lower(trim(s.matric_number)) = lower(trim(p_matric))
    and s.class_id = p_class_id
    and c.status in ('active', 'archived')
  order by s.created_at desc;
$$;

revoke all on function public.get_my_submissions(text, uuid) from public;
grant execute on function public.get_my_submissions(text, uuid) to anon, authenticated;