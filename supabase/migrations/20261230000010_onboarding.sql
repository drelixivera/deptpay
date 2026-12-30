-- Rep onboarding functions, super_admins table, policies, and invite flow.

-- 1. super_admins table
create table if not exists public.super_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.super_admins enable row level security;
revoke all on public.super_admins from anon, authenticated;

-- 2. is_super_admin function
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.super_admins
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

-- 3. Classes visibility policies
drop policy if exists "Anyone can read classes" on public.classes;

create policy "Anyone can read live classes"
on public.classes for select
to anon, authenticated
using (status in ('active', 'archived'));

create policy "Members can read their own classes"
on public.classes for select
to authenticated
using (public.is_member_of(id));

-- 4. create_class function
create or replace function public.create_class(
  p_department_id uuid,
  p_level integer,
  p_session text
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_dept record;
  v_slug text;
  v_name text;
  v_pending_count integer;
  v_class_id uuid;
  v_y1 int;
  v_y2 int;
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;

  if p_level not in (100, 200, 300, 400, 500, 600) then
    raise exception 'Invalid level.';
  end if;

  if p_session !~ '^[0-9]{4}/[0-9]{4}$' then
    raise exception 'Invalid session format.';
  end if;

  v_y1 := substring(p_session from 1 for 4)::int;
  v_y2 := substring(p_session from 6 for 4)::int;
  if v_y2 <> v_y1 + 1 then
    raise exception 'Invalid session years.';
  end if;

  select * into v_dept from public.departments where id = p_department_id;
  if not found then
    raise exception 'Unknown department.';
  end if;

  v_slug := lower(v_dept.code) || '-' || p_level || 'l';
  v_name := upper(v_dept.code) || ' ' || p_level || 'L';

  select count(*) into v_pending_count
  from public.classes
  where created_by = auth.uid() and status = 'pending';

  if v_pending_count >= 3 then
    raise exception 'You already have 3 classes waiting for approval.';
  end if;

  if exists (
    select 1 from public.classes
    where slug = v_slug and status <> 'archived'
  ) then
    raise exception 'A class with this link already exists. Ask its head rep for an invite code.'
      using errcode = '23505';
  end if;

  insert into public.classes (department_id, level, session, slug, name, status, created_by)
  values (p_department_id, p_level, p_session, v_slug, v_name, 'pending', auth.uid())
  returning id into v_class_id;

  insert into public.class_members (class_id, user_id, role)
  values (v_class_id, auth.uid(), 'head_rep');

  return v_class_id;
end;
$$;

revoke all on function public.create_class(uuid, integer, text) from public, anon;
grant execute on function public.create_class(uuid, integer, text) to authenticated;

-- 5. create_invite function
create or replace function public.create_invite(
  p_class_id uuid
)
returns text
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_status text;
  v_open_count integer;
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea;
  code_chars text[] := array[]::text[];
  i int;
  b int;
  raw_code text;
  plain_code text;
  hash_val text;
begin
  if not public.is_head_rep_of(p_class_id) then
    raise exception 'Only the head rep can create invites.';
  end if;

  select status into v_status from public.classes where id = p_class_id;
  if v_status not in ('pending', 'active') then
    raise exception 'Class is not pending or active.';
  end if;

  select count(*) into v_open_count
  from public.class_invites
  where class_id = p_class_id
    and revoked = false
    and expires_at > now()
    and uses < max_uses;

  if v_open_count >= 10 then
    raise exception 'Too many open invites. Revoke one first.';
  end if;

  bytes := gen_random_bytes(8);
  for i in 0..7 loop
    b := get_byte(bytes, i);
    code_chars := array_append(code_chars, substr(alphabet, (b % length(alphabet)) + 1, 1));
  end loop;
  raw_code := array_to_string(code_chars, '');
  plain_code := substr(raw_code, 1, 4) || '-' || substr(raw_code, 5, 4);
  hash_val := encode(digest(plain_code, 'sha256'), 'hex');

  insert into public.class_invites (class_id, role, code_hash, created_by, expires_at, max_uses, uses, revoked)
  values (p_class_id, 'rep', hash_val, auth.uid(), now() + interval '7 days', 1, 0, false);

  return plain_code;
end;
$$;

revoke all on function public.create_invite(uuid) from public, anon;
grant execute on function public.create_invite(uuid) to authenticated;

-- 6. redeem_invite function
create or replace function public.redeem_invite(
  p_code text
)
returns uuid
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_hash text;
  v_invite record;
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;

  v_hash := encode(digest(upper(trim(p_code)), 'sha256'), 'hex');

  select * into v_invite
  from public.class_invites
  where code_hash = v_hash
    and revoked = false
    and expires_at > now()
    and uses < max_uses
  for update;

  if not found then
    raise exception 'Invalid or expired invite code.';
  end if;

  insert into public.class_members (class_id, user_id, role)
  values (v_invite.class_id, auth.uid(), v_invite.role)
  on conflict do nothing;

  update public.class_invites
  set uses = uses + 1
  where id = v_invite.id;

  return v_invite.class_id;
end;
$$;

revoke all on function public.redeem_invite(text) from public, anon;
grant execute on function public.redeem_invite(text) to authenticated;

-- 7. revoke_invite function
create or replace function public.revoke_invite(
  p_invite_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_class_id uuid;
begin
  select class_id into v_class_id from public.class_invites where id = p_invite_id;
  if not found then
    raise exception 'Invite not found.';
  end if;

  if not public.is_head_rep_of(v_class_id) then
    raise exception 'Only the head rep can revoke invites.';
  end if;

  update public.class_invites
  set revoked = true
  where id = p_invite_id;
end;
$$;

revoke all on function public.revoke_invite(uuid) from public, anon;
grant execute on function public.revoke_invite(uuid) to authenticated;

-- 8. set_class_status function
create or replace function public.set_class_status(
  p_class_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Not allowed.';
  end if;

  if p_status not in ('active', 'suspended') then
    raise exception 'Invalid status.';
  end if;

  update public.classes
  set status = p_status
  where id = p_class_id;
end;
$$;

revoke all on function public.set_class_status(uuid, text) from public, anon;
grant execute on function public.set_class_status(uuid, text) to authenticated;

-- 9. admin_pending_classes function
create or replace function public.admin_pending_classes()
returns table (
  id uuid,
  name text,
  slug text,
  session text,
  created_at timestamptz,
  rep_email text
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Not allowed.';
  end if;

  return query
  select c.id, c.name, c.slug, c.session, c.created_at, u.email::text as rep_email
  from public.classes c
  left join auth.users u on u.id = c.created_by
  where c.status = 'pending';
end;
$$;

revoke all on function public.admin_pending_classes() from public, anon;
grant execute on function public.admin_pending_classes() to authenticated;
