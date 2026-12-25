-- Who created each payment item (assistant reps will only see their own).
alter table public.campaigns
  add column if not exists created_by uuid references auth.users(id) on delete set null;

create index if not exists idx_campaigns_created_by on public.campaigns (created_by);

-- Who handed over each item at distribution.
alter table public.submissions
  add column if not exists collected_by uuid references auth.users(id) on delete set null;

-- A payment item that has submissions cannot be deleted. Archive it instead.
-- This is a trigger (not just a foreign key) so it also stops the old
-- "delete the item and every receipt under it" cascade.
create or replace function public.prevent_campaign_delete_with_submissions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.submissions where campaign_id = old.id) then
    raise exception 'This payment item has submissions and cannot be deleted. Archive it instead.'
      using errcode = '23503';
  end if;
  return old;
end;
$$;

drop trigger if exists campaigns_block_delete_with_submissions on public.campaigns;
create trigger campaigns_block_delete_with_submissions
before delete on public.campaigns
for each row execute function public.prevent_campaign_delete_with_submissions();