-- Move existing classes, reps and payment items into the new schema.
-- Safe to run twice: every step only touches rows that are still unmigrated.

-- 1. Fill department, level and session from slugs like 'che-300l'.
update public.classes c
set department_id = d.id,
    level         = (regexp_match(c.slug, '^[a-z]+-([0-9]{3})l$'))[1]::integer,
    session       = '2026/2027',
    status        = 'active'
from public.departments d
where c.slug ~ '^[a-z]+-[0-9]{3}l$'
  and d.code = split_part(c.slug, '-', 1)
  and c.department_id is null;

-- 2. Copy profiles into class_members.
--    The earliest-registered rep of each class becomes head_rep.
insert into public.class_members (class_id, user_id, role)
select p.class_id,
       p.id,
       case when row_number() over (partition by p.class_id order by u.created_at, p.id) = 1
            then 'head_rep' else 'rep' end
from public.profiles p
join auth.users u on u.id = p.id
where p.class_id is not null
on conflict (class_id, user_id) do nothing;

-- 3. The head rep is the class creator.
update public.classes c
set created_by = m.user_id
from public.class_members m
where m.class_id = c.id
  and m.role = 'head_rep'
  and c.created_by is null;

-- 4. Existing payment items belong to their class's head rep.
update public.campaigns camp
set created_by = m.user_id
from public.class_members m
where m.class_id = camp.class_id
  and m.role = 'head_rep'
  and camp.created_by is null;