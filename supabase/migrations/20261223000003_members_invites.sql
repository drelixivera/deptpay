-- Who belongs to which class, and with what role.
create table if not exists public.class_members (
  class_id   uuid not null references public.classes(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null check (role in ('head_rep', 'rep')),
  created_at timestamptz not null default timezone('utc'::text, now()),
  primary key (class_id, user_id)
);

create index if not exists idx_class_members_user_id on public.class_members (user_id);

-- A class has at most one head rep.
create unique index if not exists class_members_one_head_rep
  on public.class_members (class_id)
  where role = 'head_rep';

-- Helper functions used by policies. SECURITY DEFINER avoids policies that
-- read class_members from inside a class_members policy (infinite recursion).
create or replace function public.is_member_of(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.class_members
    where class_id = p_class_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_head_rep_of(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.class_members
    where class_id = p_class_id and user_id = auth.uid() and role = 'head_rep'
  );
$$;

revoke all on function public.is_member_of(uuid) from public, anon;
revoke all on function public.is_head_rep_of(uuid) from public, anon;
grant execute on function public.is_member_of(uuid) to authenticated;
grant execute on function public.is_head_rep_of(uuid) to authenticated;

alter table public.class_members enable row level security;

-- You can always see your own memberships; head reps see their whole team.
drop policy if exists "Members can read memberships" on public.class_members;
create policy "Members can read memberships"
on public.class_members for select
to authenticated
using (user_id = auth.uid() or public.is_head_rep_of(class_id));

-- No insert/update/delete policies: membership changes go through
-- controlled functions in a later migration.
revoke all on public.class_members from anon, authenticated;
grant select on public.class_members to authenticated;

-- Invite codes: stored hashed, with expiry, a use limit and revoke.
create table if not exists public.class_invites (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes(id) on delete cascade,
  role       text not null default 'rep' check (role = 'rep'),
  code_hash  text not null unique,
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  max_uses   integer not null default 1 check (max_uses >= 1),
  uses       integer not null default 0 check (uses >= 0),
  revoked    boolean not null default false,
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_class_invites_class_id on public.class_invites (class_id);

alter table public.class_invites enable row level security;

drop policy if exists "Head reps can read their class invites" on public.class_invites;
create policy "Head reps can read their class invites"
on public.class_invites for select
to authenticated
using (public.is_head_rep_of(class_id));

-- Creating and redeeming invites will go through functions, not direct writes.
revoke all on public.class_invites from anon, authenticated;
grant select on public.class_invites to authenticated;