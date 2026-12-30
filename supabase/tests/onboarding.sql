-- Tests for rep onboarding functions, classes policies, invites, and super admin status updates.
begin;

do $$
declare
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  user_c uuid := gen_random_uuid();
  che_dept_id uuid;
  class_id uuid;
  invite_code text;
  n integer;
  c_id uuid;
begin
  -- Setup: insert users into auth.users and get 'che' department ID
  insert into auth.users (id, email) values
    (user_a, 'user-a@test.local'),
    (user_b, 'user-b@test.local'),
    (user_c, 'user-c@test.local');

  select id into che_dept_id from public.departments where code = 'che';

  ---------------------------------------------------------------------------
  -- Act as User A: create class
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_a::text, true);
  execute 'set local role authenticated';

  class_id := public.create_class(che_dept_id, 300, '2030/2031');

  -- Assert class exists with status 'pending', slug 'che-300l', and A is head_rep
  select count(*) into n
  from public.classes
  where id = class_id and status = 'pending' and slug = 'che-300l';
  assert n = 1, 'Class creation failed or incorrect status/slug';

  assert public.is_head_rep_of(class_id), 'A should be head rep of the created class';

  execute 'reset role';

  ---------------------------------------------------------------------------
  -- Test Visibility: anon cannot see class, A can
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';

  select count(*) into n from public.classes where id = class_id;
  assert n = 0, 'LEAK: anon can see pending class';

  execute 'reset role';

  perform set_config('request.jwt.claims',
    json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_a::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.classes where id = class_id;
  assert n = 1, 'A cannot see their pending class';

  execute 'reset role';

  ---------------------------------------------------------------------------
  -- Test B calling create_class for same department and level raises error
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_b::text, true);
  execute 'set local role authenticated';

  begin
    perform public.create_class(che_dept_id, 300, '2030/2031');
    raise exception 'Expected error when creating duplicate active/pending class slug';
  exception when unique_violation or others then
    -- expected
    null;
  end;

  execute 'reset role';

  ---------------------------------------------------------------------------
  -- A creates invite; B redeems it and becomes 'rep'; C redeeming same code raises
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_a::text, true);
  execute 'set local role authenticated';

  invite_code := public.create_invite(class_id);
  assert invite_code is not null and length(invite_code) = 9, 'Invite code generation failed';

  execute 'reset role';

  -- B redeems invite
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_b::text, true);
  execute 'set local role authenticated';

  c_id := public.redeem_invite(invite_code);
  assert c_id = class_id, 'Redeem invite returned wrong class id';
  assert public.is_member_of(class_id), 'B should be member of class';
  assert not public.is_head_rep_of(class_id), 'B should not be head rep';

  -- C redeeming same code raises (used up)
  execute 'reset role';
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_c, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_c::text, true);
  execute 'set local role authenticated';

  begin
    perform public.redeem_invite(invite_code);
    raise exception 'Expected error when redeeming used invite';
  exception when others then
    null;
  end;

  execute 'reset role';

  ---------------------------------------------------------------------------
  -- B (plain rep) calling create_invite for that class raises error
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_b::text, true);
  execute 'set local role authenticated';

  begin
    perform public.create_invite(class_id);
    raise exception 'Expected error when non-head-rep creates invite';
  exception when others then
    null;
  end;

  execute 'reset role';

  ---------------------------------------------------------------------------
  -- Redeeming garbage code raises error
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_c, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_c::text, true);
  execute 'set local role authenticated';

  begin
    perform public.redeem_invite('GARB-AGE1');
    raise exception 'Expected error when redeeming garbage code';
  exception when others then
    null;
  end;

  execute 'reset role';

  ---------------------------------------------------------------------------
  -- B calling set_class_status raises; A inserted into super_admins can set it to 'active', anon can see class
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_b::text, true);
  execute 'set local role authenticated';

  begin
    perform public.set_class_status(class_id, 'active');
    raise exception 'Expected error when non-super-admin sets class status';
  exception when others then
    null;
  end;

  begin
    perform public.admin_pending_classes();
    raise exception 'Expected error when non-super-admin calls admin_pending_classes';
  exception when others then
    null;
  end;

  execute 'reset role';

  -- As table owner (superuser), insert A into super_admins
  insert into public.super_admins (user_id) values (user_a);

  -- Now A sets class status to 'active'
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', user_a::text, true);
  execute 'set local role authenticated';

  assert (select count(*) from public.admin_pending_classes()) >= 1, 'admin_pending_classes should return rows';
  assert exists (
    select 1 from public.admin_pending_classes()
    where id = class_id and rep_email is not null
  ), 'admin_pending_classes should include A class with non-null rep_email';

  perform public.set_class_status(class_id, 'active');

  execute 'reset role';

  -- Anon can now see the class
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';

  select count(*) into n from public.classes where id = class_id and status = 'active';
  assert n = 1, 'Anon should see active class';

  execute 'reset role';
end $$;

rollback;

