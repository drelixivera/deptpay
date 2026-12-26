-- Things production has that the legacy files don't create.
alter table public.classes  enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "Anyone can read classes" on public.classes;
create policy "Anyone can read classes"
on public.classes for select
to anon, authenticated
using (true);

drop policy if exists "Reps can read their own profile" on public.profiles;
create policy "Reps can read their own profile"
on public.profiles for select
to authenticated
using (auth.uid() = id);

-- Legacy helper that the storage policies still use (replaced in a later phase).
create or replace function public.is_rep()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select auth.uid() is not null;
$$;

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can read receipt images by direct link" on storage.objects;
create policy "Anyone can read receipt images by direct link"
on storage.objects for select
to anon, authenticated
using (
  bucket_id = 'receipts'
  and storage.allow_only_operation('object.get_authenticated')
);

drop policy if exists "Students can upload receipts" on storage.objects;
create policy "Students can upload receipts"
on storage.objects for insert
to anon, authenticated
with check (
  bucket_id = 'receipts'
  and lower(storage.extension(name)) = any (array['jpg','jpeg','png','webp','heic','heif'])
);

drop policy if exists "Reps can update receipts" on storage.objects;
create policy "Reps can update receipts"
on storage.objects for update
to authenticated
using (bucket_id = 'receipts' and public.is_rep());

drop policy if exists "Reps can delete receipts" on storage.objects;
create policy "Reps can delete receipts"
on storage.objects for delete
to authenticated
using (bucket_id = 'receipts' and public.is_rep());