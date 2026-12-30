-- Proves that class A's rep cannot touch class B's data, and that anonymous
-- visitors cannot read or forge submissions. Everything is rolled back at the end.
begin;

do $$
declare
  class_a uuid := gen_random_uuid();
  class_b uuid := gen_random_uuid();
  user_a  uuid := gen_random_uuid();
  user_b  uuid := gen_random_uuid();
  camp_a  uuid := gen_random_uuid();
  camp_b  uuid := gen_random_uuid();
  sub_a   uuid := gen_random_uuid();
  sub_b   uuid := gen_random_uuid();
  n       integer;
begin
  -- Setup runs as the database owner, so row-level security does not apply here.
  insert into auth.users (id, email) values
    (user_a, 'rep-a@test.local'),
    (user_b, 'rep-b@test.local');

  insert into public.classes (id, name, slug) values
    (class_a, 'RLS Test A', 'rls-test-a'),
    (class_b, 'RLS Test B', 'rls-test-b');

  insert into public.class_members (class_id, user_id, role) values
    (class_a, user_a, 'head_rep'),
    (class_b, user_b, 'head_rep');

  -- Inactive on purpose: active items are public by design.
  insert into public.campaigns
    (id, class_id, title, amount, bank_name, account_number, account_name, is_active) values
    (camp_a, class_a, 'Item A', 1000, 'Bank', '1234567890', 'Rep A', false),
    (camp_b, class_b, 'Item B', 1000, 'Bank', '1234567890', 'Rep B', false);

  insert into public.submissions
    (id, class_id, campaign_id, full_name, matric_number, receipt_url, status) values
    (sub_a, class_a, camp_a, 'Student A', '20/0001', 'x', 'pending'),
    (sub_b, class_b, camp_b, 'Student B', '20/0002', 'x', 'pending');

  ---------------------------------------------------------------------------
  -- Act as rep A
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_a::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.submissions where id = sub_a;
  assert n = 1, 'rep A cannot read their own class submission';

  select count(*) into n from public.submissions where id = sub_b;
  assert n = 0, 'LEAK: rep A can read a class B submission';

  select count(*) into n from public.campaigns where id = camp_b;
  assert n = 0, 'LEAK: rep A can read a class B inactive campaign';

  select count(*) into n from public.class_members where user_id = user_a;
  assert n = 1, 'rep A cannot read their own membership';

  select count(*) into n from public.class_members where user_id = user_b;
  assert n = 0, 'LEAK: rep A can read rep B membership';

  update public.submissions set status = 'approved' where id = sub_b;
  get diagnostics n = row_count;
  assert n = 0, 'LEAK: rep A could update a class B submission';

  delete from public.submissions where id = sub_b;
  get diagnostics n = row_count;
  assert n = 0, 'LEAK: rep A could delete a class B submission';

  update public.campaigns set title = 'Hacked' where id = camp_b;
  get diagnostics n = row_count;
  assert n = 0, 'LEAK: rep A could edit a class B campaign';

  delete from public.campaigns where id = camp_b;
  get diagnostics n = row_count;
  assert n = 0, 'LEAK: rep A could delete a class B campaign';

  update public.submissions set status = 'approved' where id = sub_a;
  get diagnostics n = row_count;
  assert n = 1, 'rep A cannot approve a submission in their own class';

  execute 'reset role';

  ---------------------------------------------------------------------------
  -- Act as an anonymous visitor
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';

  select count(*) into n from public.submissions;
  assert n = 0, 'LEAK: anon can read submissions';

  select count(*) into n from public.campaigns where id in (camp_a, camp_b);
  assert n = 0, 'LEAK: anon can read inactive campaigns';

  begin
    insert into public.submissions
      (class_id, campaign_id, full_name, matric_number, receipt_url, status)
    values (class_a, camp_a, 'Forged Student', '20/9999', 'x', 'approved');
    raise exception 'LEAK: anon inserted an already-approved submission';
  exception when insufficient_privilege then
    null;  -- blocked, as intended
  end;

  begin
    perform count(*) from public.class_members;
    raise exception 'LEAK: anon can read class_members';
  exception when insufficient_privilege then
    null;  -- blocked, as intended
  end;

  execute 'reset role';
end $$;

rollback;
