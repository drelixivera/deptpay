-- Who created each payment item (assistant reps will only see their own).
alter table public.campaigns
  add column if not exists created_by uuid references auth.users(id) on delete set null;

create index if not exists idx_campaigns_created_by on public.campaigns (created_by);

-- Who handed over each item at distribution.
alter table public.submissions
  add column if not exists collected_by uuid references auth.users(id) on delete set null;
