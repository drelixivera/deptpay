-- Departments: a fixed list managed by super-admins.
create table if not exists public.departments (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code = lower(code) and code ~ '^[a-z]{2,6}$'),
  name       text not null unique,
  created_at timestamptz not null default timezone('utc'::text, now())
);

alter table public.departments enable row level security;

-- Anyone can read the list (students and reps need it).
-- No insert/update/delete policies: only super-admins (via SQL for now) change it.
drop policy if exists "Anyone can read departments" on public.departments;
create policy "Anyone can read departments"
on public.departments for select
to anon, authenticated
using (true);

revoke all on public.departments from anon, authenticated;
grant select on public.departments to anon, authenticated;

-- Seed the departments already known to the app.
insert into public.departments (code, name) values
  ('che', 'Chemical Engineering'),
  ('mee', 'Mechanical Engineering'),
  ('cve', 'Civil Engineering'),
  ('eee', 'Electrical/Electronics Engineering'),
  ('ade', 'Agricultural Engineering'),
  ('cpe', 'Computer Engineering'),
  ('fst', 'Food Science & Technology')
on conflict (code) do nothing;

-- Requests from reps whose department is not listed.
create table if not exists public.department_requests (
  id           uuid primary key default gen_random_uuid(),
  requested_by uuid not null references auth.users(id) on delete cascade,
  name         text not null check (length(trim(name)) >= 3),
  status       text not null default 'pending'
               check (status in ('pending', 'approved', 'rejected')),
  created_at   timestamptz not null default timezone('utc'::text, now())
);

alter table public.department_requests enable row level security;

drop policy if exists "Users can create their own department requests" on public.department_requests;
create policy "Users can create their own department requests"
on public.department_requests for insert
to authenticated
with check (requested_by = auth.uid() and status = 'pending');

drop policy if exists "Users can read their own department requests" on public.department_requests;
create policy "Users can read their own department requests"
on public.department_requests for select
to authenticated
using (requested_by = auth.uid());

revoke all on public.department_requests from anon, authenticated;
grant select, insert on public.department_requests to authenticated;