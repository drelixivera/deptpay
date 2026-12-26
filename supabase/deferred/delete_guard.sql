-- DEFERRED: apply this together with the updated Manage screen.
-- Blocks deleting a payment item that has submissions.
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