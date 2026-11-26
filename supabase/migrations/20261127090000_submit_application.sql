-- Atomic application submission for server code (service role only).
--
-- The Next.js server validates input, verifies the phone, and recomputes every price from the
-- catalogue before calling this. The function only writes: customer, consents, eligibility check,
-- application and items, in one transaction. Creating the application also writes the first
-- history event (trigger from the rules migration).

create function public.submit_application(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  cust jsonb := p -> 'customer';
  app jsonb := p -> 'application';
  customer_uuid uuid;
  eligibility_uuid uuid;
  app_uuid uuid;
  app_code text;
  item jsonb;
  consent jsonb;
begin
  if jsonb_typeof(p -> 'items') is distinct from 'array' or jsonb_array_length(p -> 'items') = 0 then
    raise exception 'An application needs at least one device' using errcode = 'check_violation';
  end if;

  -- One customer per verified phone number: later applications reuse and refresh the record.
  select id into customer_uuid from public.customers where phone = cust ->> 'phone' limit 1;
  if customer_uuid is null then
    insert into public.customers (full_name, phone, phone_verified_at, email, state, address, earning_type, employer_or_business)
    values (cust ->> 'full_name', cust ->> 'phone', now(), cust ->> 'email', cust ->> 'state',
            cust ->> 'address', cust ->> 'earning_type', cust ->> 'employer_or_business')
    returning id into customer_uuid;
  else
    update public.customers
       set full_name = cust ->> 'full_name', phone_verified_at = now(), email = cust ->> 'email',
           state = cust ->> 'state', address = cust ->> 'address', earning_type = cust ->> 'earning_type',
           employer_or_business = cust ->> 'employer_or_business'
     where id = customer_uuid;
  end if;

  if p ? 'eligibility' and jsonb_typeof(p -> 'eligibility') = 'object' then
    insert into public.eligibility_checks (customer_id, answers, result)
    values (customer_uuid, p -> 'eligibility' -> 'answers', (p -> 'eligibility' ->> 'result')::public.eligibility_result)
    returning id into eligibility_uuid;
  end if;

  for consent in select * from jsonb_array_elements(coalesce(p -> 'consents', '[]'::jsonb)) loop
    insert into public.consents (customer_id, purpose, text_version)
    values (customer_uuid, consent ->> 'purpose', consent ->> 'text_version');
  end loop;

  insert into public.applications (
    customer_id, organisation_id, eligibility_check_id, repayment_route, period_months,
    delivery, delivery_address, location_id, lotus_reference
  ) values (
    customer_uuid, nullif(app ->> 'organisation_id', '')::uuid, eligibility_uuid, app ->> 'repayment_route',
    (app ->> 'period_months')::int, (app ->> 'delivery')::public.delivery_method,
    app ->> 'delivery_address', nullif(app ->> 'location_id', '')::uuid, app ->> 'lotus_reference'
  ) returning id, code into app_uuid, app_code;

  for item in select * from jsonb_array_elements(p -> 'items') loop
    insert into public.application_items (application_id, device_id, quantity, price_naira, monthly_naira)
    values (app_uuid, item ->> 'device_id', coalesce((item ->> 'quantity')::int, 1),
            (item ->> 'price_naira')::int, (item ->> 'monthly_naira')::int);
  end loop;

  return app_code;
end $$;

revoke all on function public.submit_application(jsonb) from public, anon, authenticated;
grant execute on function public.submit_application(jsonb) to service_role;
