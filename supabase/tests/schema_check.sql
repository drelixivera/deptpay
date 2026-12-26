do $$
begin
  assert (select count(*) from public.departments) >= 7, 'departments not seeded';
  assert exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='classes' and column_name='session'),
         'classes.session missing';
  assert exists (select 1 from information_schema.tables
                 where table_schema='public' and table_name='class_members'), 'class_members missing';
  assert exists (select 1 from information_schema.tables
                 where table_schema='public' and table_name='class_invites'), 'class_invites missing';
  assert exists (select 1 from pg_indexes where indexname='classes_live_slug_key'),
         'live slug index missing';
  assert exists (select 1 from pg_trigger where tgname='campaigns_block_delete_with_submissions'),
         'delete trigger missing';
  assert not exists (select 1 from pg_proc p
                     where p.proname='get_my_submissions'
                       and pg_get_function_result(p.oid) ~ '(phone_number|receipt_url)'),
         'track status still leaks fields';
end $$;