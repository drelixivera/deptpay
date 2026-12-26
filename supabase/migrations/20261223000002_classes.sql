-- Classes: add department, level, session, status and creator.

alter table public.classes
  add column if not exists department_id uuid references public.departments(id),
  add column if not exists level         integer,
  add column if not exists session       text,
  add column if not exists status        text not null default 'active',
  add column if not exists created_by    uuid references auth.users(id) on delete set null;

alter table public.classes drop constraint if exists classes_level_check;
alter table public.classes add constraint classes_level_check
  check (level is null or level in (100, 200, 300, 400, 500, 600));

alter table public.classes drop constraint if exists classes_session_check;
alter table public.classes add constraint classes_session_check
  check (session is null or session ~ '^[0-9]{4}/[0-9]{4}$');

alter table public.classes drop constraint if exists classes_status_check;
alter table public.classes add constraint classes_status_check
  check (status in ('pending', 'active', 'suspended', 'archived'));

-- The old rules said "one class per name" and "one class per slug, ever".
-- With sessions, CHE 300L exists once per year, so both must go.
alter table public.classes drop constraint if exists classes_name_key;
alter table public.classes drop constraint if exists classes_slug_key;

-- A slug must be unique only among classes that are not archived.
-- This lets /che-300l always mean "the current CHE 300L".
create unique index if not exists classes_live_slug_key
  on public.classes (slug)
  where status <> 'archived';

-- One class per department + level + session.
create unique index if not exists classes_dept_level_session_key
  on public.classes (department_id, level, session)
  where department_id is not null;

create index if not exists idx_classes_department_id on public.classes (department_id);

-- Keep the creator's user id private: the public can read every column except created_by.
revoke all on public.classes from anon, authenticated;
grant select (id, name, slug, department_id, level, session, status, created_at)
  on public.classes to anon, authenticated;