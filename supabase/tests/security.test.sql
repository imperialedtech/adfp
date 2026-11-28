-- Database security and rules tests. Run with `npm run db:test` (rolled back afterwards).
-- Each block raises an exception on failure; the runner reports the first one.

-- ---------------------------------------------------------------- fixtures (as table owner)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'iet@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'lotus@test.local'),
  ('00000000-0000-0000-0000-0000000000a3', 't2@test.local'),
  ('00000000-0000-0000-0000-0000000000a4', 'partner@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'cust1@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'cust2@test.local');

insert into public.profiles (id, kind, staff_role, display_name) values
  ('00000000-0000-0000-0000-0000000000a1', 'staff', 'iet_admin', 'IET Admin'),
  ('00000000-0000-0000-0000-0000000000a2', 'staff', 'lotus_officer', 'LOTUS Officer'),
  ('00000000-0000-0000-0000-0000000000a3', 'staff', 't2_desk', 'T2 Desk'),
  ('00000000-0000-0000-0000-0000000000a4', 'staff', 'partnerships', 'Partnerships'),
  ('00000000-0000-0000-0000-0000000000b1', 'customer', null, 'Customer One'),
  ('00000000-0000-0000-0000-0000000000b2', 'customer', null, 'Customer Two');

insert into public.customers (id, profile_id, full_name, phone) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b1', 'Ada Okafor', '08031182290'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000b2', 'Bayo Lawal', '08099887766');

insert into public.devices (id, category, category_label, name) values ('test-dev', 'laptop', 'Laptop', 'Test device');
insert into public.device_prices (device_id, price_naira, monthly24_naira, stock) values ('test-dev', 100000, 5000, 'in_stock');
insert into public.audit_log (action, entity) values ('test', 'test');

insert into public.applications (id, customer_id, repayment_route, period_months, delivery, delivery_address) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'salary', 24, 'delivery', '1 Test Street');

-- ---------------------------------------------------------------- creation side effects
do $$
begin
  if (select code from public.applications where id = '20000000-0000-0000-0000-000000000001') !~ '^ADFP-[A-HJ-NP-Z2-9]{6}$' then
    raise exception 'application code has the wrong format';
  end if;
  if (select count(*) from public.application_events where application_id = '20000000-0000-0000-0000-000000000001') <> 1 then
    raise exception 'creating an application must write exactly one history event';
  end if;
end $$;

-- ---------------------------------------------------------------- anonymous visitors
set local role anon;
do $$
declare n int;
begin
  select count(*) into n from public.devices;
  if n = 0 then raise exception 'anon must see the active catalogue'; end if;
  select count(*) into n from public.device_prices;
  if n = 0 then raise exception 'anon must see current prices'; end if;

  begin perform 1 from public.applications; raise exception 'anon read applications';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.customers; raise exception 'anon read customers';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.otp_challenges; raise exception 'anon read otp_challenges';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.audit_log; raise exception 'anon read audit_log';
  exception when insufficient_privilege then null; end;
  begin perform public.current_staff_role(); raise exception 'anon executed a function';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------------------------------------------------------------- customers see only their own data
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.applications) <> 1 then raise exception 'customer one must see exactly their application'; end if;
  if (select count(*) from public.customers) <> 1 then raise exception 'customer one must see only themself'; end if;
  if (select count(*) from public.application_events) <> 1 then raise exception 'customer one must see their own history'; end if;
  begin perform public.advance_application('20000000-0000-0000-0000-000000000001', 'approved');
    raise exception 'a customer advanced an application';
  exception when insufficient_privilege then null; end;
  begin update public.applications set status = 'delivered'; raise exception 'customer updated applications';
  exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.applications) <> 0 then raise exception 'customer two must not see customer one''s application'; end if;
end $$;
reset role;

-- ---------------------------------------------------------------- status workflow and role ownership
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated","aal":"aal2"}', true);
do $$
begin
  -- T2 cannot read the base tables, only the masked view.
  if (select count(*) from public.applications) <> 0 then raise exception 't2_desk must not read applications'; end if;
  if (select count(*) from public.customers) <> 0 then raise exception 't2_desk must not read customers'; end if;
  if (select customer_name from public.applications_masked where id = '20000000-0000-0000-0000-000000000001') <> 'A** O*****' then
    raise exception 'masked name is wrong: %', (select customer_name from public.applications_masked where id = '20000000-0000-0000-0000-000000000001');
  end if;
  if (select customer_phone from public.applications_masked where id = '20000000-0000-0000-0000-000000000001') !~ '^0803\*+290$' then
    raise exception 'masked phone is wrong: %', (select customer_phone from public.applications_masked where id = '20000000-0000-0000-0000-000000000001');
  end if;
  if public.mask_phone('+2348031182290') <> '0803****290' then
    raise exception 'canonical phone masked wrongly: %', public.mask_phone('+2348031182290');
  end if;
  -- And cannot do LOTUS's step.
  begin perform public.advance_application('20000000-0000-0000-0000-000000000001', 'approved');
    raise exception 't2_desk approved an application';
  exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}', true);
do $$
begin
  begin perform public.advance_application('20000000-0000-0000-0000-000000000001', 'approved');
    raise exception 'iet_admin approved financing, which only LOTUS may do';
  exception when insufficient_privilege then null; end;
  if (select count(*) from public.applications_masked) <> 0 then raise exception 'iet_admin must not get the masked view'; end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated","aal":"aal2"}', true);
do $$
begin
  begin perform public.advance_application('20000000-0000-0000-0000-000000000001', 'delivered');
    raise exception 'an illegal jump was allowed';
  exception when check_violation then null; end;
  if public.advance_application('20000000-0000-0000-0000-000000000001', 'approved', 'Looks good') <> 'approved' then
    raise exception 'lotus_officer could not approve';
  end if;
  if (select count(*) from public.application_notes where application_id = '20000000-0000-0000-0000-000000000001') <> 1 then raise exception 'the note was not saved'; end if;
  if (select count(*) from public.audit_log) <> 0 then raise exception 'lotus read the audit log'; end if;
end $$;
reset role;

-- history is written by the database and cannot be edited
do $$
begin
  if (select count(*) from public.application_events where application_id = '20000000-0000-0000-0000-000000000001') <> 2 then
    raise exception 'the status change must add one history event';
  end if;
  if (select actor_role from public.application_events where to_status = 'approved' and application_id = '20000000-0000-0000-0000-000000000001') <> 'lotus_officer' then
    raise exception 'the event must record the acting role';
  end if;
  begin update public.application_events set note = 'tampered'; raise exception 'events were editable';
  exception when insufficient_privilege then null; end;
  begin delete from public.application_events; raise exception 'events were deletable';
  exception when insufficient_privilege then null; end;
end $$;

-- ---------------------------------------------------------------- price history
do $$
begin
  insert into public.device_prices (device_id, price_naira, monthly24_naira, stock)
  select id, 123456, 7000, 'in_stock' from public.devices where id = 'test-dev';
  if (select count(*) from public.device_prices where device_id = 'test-dev' and effective_to is null) <> 1 then
    raise exception 'exactly one current price must remain';
  end if;
  if (select count(*) from public.device_prices where device_id = 'test-dev') < 2 then
    raise exception 'old price must be kept as history';
  end if;
end $$;

-- ---------------------------------------------------------------- submit_application (server only)
do $$
declare
  app_code text;
  payload jsonb := jsonb_build_object(
    'customer', jsonb_build_object('full_name', 'Chidi Eze', 'phone', '+2348031112222', 'email', 'c@x.test',
                                   'state', 'Lagos', 'address', '2 Test Road', 'earning_type', 'salary',
                                   'employer_or_business', 'Test Co'),
    'eligibility', jsonb_build_object('answers', '{"earn":"salary"}'::jsonb, 'result', 'eligible'),
    'consents', jsonb_build_array(jsonb_build_object('purpose', 'share_with_partners', 'text_version', 'v0')),
    'application', jsonb_build_object('repayment_route', 'salary_deduction', 'period_months', 24,
                                      'delivery', 'delivery', 'delivery_address', '2 Test Road'),
    'items', jsonb_build_array(jsonb_build_object('device_id', 'test-dev', 'price_naira', 100000, 'monthly_naira', 5000)));
begin
  app_code := public.submit_application(payload);
  if app_code !~ '^ADFP-' then raise exception 'submit_application returned %', app_code; end if;
  if (select count(*) from public.application_items i join public.applications a on a.id = i.application_id where a.code = app_code) <> 1 then
    raise exception 'item was not saved';
  end if;
  -- A second application from the same phone reuses the customer.
  perform public.submit_application(payload);
  if (select count(*) from public.customers where phone = '+2348031112222') <> 1 then
    raise exception 'customer was duplicated';
  end if;
  begin perform public.submit_application('{}'::jsonb); raise exception 'empty application accepted';
  exception when check_violation then null; end;
end $$;

set local role anon;
do $$
begin
  begin perform public.submit_application('{}'::jsonb); raise exception 'anon submitted an application';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
do $$
begin
  begin perform public.submit_application('{}'::jsonb); raise exception 'a signed-in user submitted an application';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------------------------------------------------------------- two-factor gate and audit log
-- These checks run with the switch ON (changed inside this test transaction only, then rolled back).
reset role;
update public.app_settings set value = 'true' where key = 'staff_mfa_required';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated","aal":"aal1"}', true);
do $$
begin
  if public.current_staff_role() is not null then raise exception 'a password-only session must hold no staff role'; end if;
  if (select count(*) from public.applications) <> 0 then raise exception 'aal1 staff must not read applications'; end if;
  begin perform public.advance_application('20000000-0000-0000-0000-000000000001', 'device_setup');
    raise exception 'aal1 staff changed a status';
  exception when insufficient_privilege then null; end;
  begin perform public.log_audit('x', 'y'); raise exception 'aal1 staff wrote to the audit log';
  exception when insufficient_privilege then null; end;
  if (select count(*) from public.profiles) <> 1 then raise exception 'a profile must still be readable to its owner at aal1'; end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}', true);
do $$
begin
  perform public.log_audit('viewed_application', 'application', '20000000-0000-0000-0000-000000000001', '{"via":"test"}');
  if (select count(*) from public.audit_log where action = 'viewed_application' and entity_id = '20000000-0000-0000-0000-000000000001') <> 1 then raise exception 'audit entry missing'; end if;
  if (select actor_role from public.audit_log where action = 'viewed_application' and entity_id = '20000000-0000-0000-0000-000000000001') <> 'iet_admin' then raise exception 'audit entry has the wrong role'; end if;
  begin insert into public.audit_log (action, entity) values ('forged', 'x'); raise exception 'direct audit insert allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------------------------------------------------------------- Champion attribution
do $$
declare
  champ uuid;
  app_code text;
begin
  insert into public.champions (code, full_name, active) values ('CH-TEST1', 'Test Champion', true) returning id into champ;
  app_code := public.submit_application(jsonb_build_object(
    'customer', jsonb_build_object('full_name', 'Ref Tester', 'phone', '+2348055550001', 'state', 'Lagos', 'address', 'x', 'earning_type', 'business'),
    'consents', '[]'::jsonb,
    'application', jsonb_build_object('repayment_route', 'direct_debit', 'period_months', 12, 'delivery', 'delivery',
                                      'delivery_address', 'x', 'champion_id', champ),
    'items', jsonb_build_array(jsonb_build_object('device_id', 'test-dev', 'price_naira', 100000, 'monthly_naira', 9000))));
  if (select count(*) from public.referrals r join public.applications a on a.id = r.application_id
       where a.code = app_code and r.champion_id = champ) <> 1 then
    raise exception 'referral was not recorded';
  end if;
  if (select champion_id from public.applications where code = app_code) <> champ then
    raise exception 'application is not attributed to the Champion';
  end if;
end $$;

-- ---------------------------------------------------------------- rate limiting
do $$
begin
  if not public.take_rate_limit('test', 'k1', 2, 60) then raise exception 'first attempt refused'; end if;
  if not public.take_rate_limit('test', 'k1', 2, 60) then raise exception 'second attempt refused'; end if;
  if public.take_rate_limit('test', 'k1', 2, 60) then raise exception 'third attempt allowed over the limit'; end if;
  if not public.take_rate_limit('test', 'k2', 2, 60) then raise exception 'a different key was limited'; end if;
end $$;
set local role anon;
do $$
begin
  begin perform public.take_rate_limit('x', 'y', 1, 60); raise exception 'anon called take_rate_limit';
  exception when insufficient_privilege then null; end;
  begin perform count(*) from public.rate_limit_events; raise exception 'anon read rate_limit_events';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------------------------------------------------------------- customer accounts
do $$
begin
  insert into public.customer_accounts (email, full_name, password_hash) values ('Person@Example.com', 'Test Person', 'x');
  begin
    insert into public.customer_accounts (email, full_name, password_hash) values ('person@example.com', 'Dup', 'x');
    raise exception 'duplicate email (different case) was allowed';
  exception when unique_violation then null; end;
end $$;
set local role anon;
do $$
begin
  begin perform count(*) from public.customer_accounts; raise exception 'anon read customer_accounts';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
do $$
begin
  begin perform count(*) from public.customer_account_applications; raise exception 'authenticated read account links';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------------------------------------------------------------- two-factor switch
reset role;
update public.app_settings set value = 'false' where key = 'staff_mfa_required';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated","aal":"aal1"}', true);
do $$
begin
  if public.staff_mfa_required() then raise exception 'switch should be off'; end if;
  if public.current_staff_role() is null then raise exception 'with two-factor off, a password-only staff session must hold its role'; end if;
end $$;
reset role;
delete from public.app_settings where key = 'staff_mfa_required';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated","aal":"aal1"}', true);
do $$
begin
  if not public.staff_mfa_required() then raise exception 'a missing setting must mean two-factor is required'; end if;
  if public.current_staff_role() is not null then raise exception 'a missing setting must not weaken the gate'; end if;
end $$;
reset role;
set local role anon;
do $$
begin
  begin perform count(*) from public.app_settings; raise exception 'anon read app_settings';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
