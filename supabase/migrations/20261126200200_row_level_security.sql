-- Row Level Security: default deny, then open only what each role needs.
--
-- Who connects how:
--   anon           public visitors using the publishable key: catalogue only.
--   authenticated  signed-in customers and staff. Staff role is read from public.profiles.
--   service_role   trusted Next.js server code (secret key). Bypasses RLS; used for anonymous
--                  applicants, OTP, partner callbacks and anything else the browser must not do.

-- ---------------------------------------------------------------- start from nothing
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Anything created later must opt in explicitly.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
-- Postgres grants EXECUTE to PUBLIC on every new function; this (schema-less) form removes that default.
alter default privileges revoke execute on functions from public;

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.consents enable row level security;
alter table public.devices enable row level security;
alter table public.device_prices enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.locations enable row level security;
alter table public.organisations enable row level security;
alter table public.organisation_codes enable row level security;
alter table public.champions enable row level security;
alter table public.leads enable row level security;
alter table public.eligibility_checks enable row level security;
alter table public.applications enable row level security;
alter table public.application_items enable row level security;
alter table public.application_events enable row level security;
alter table public.application_notes enable row level security;
alter table public.referrals enable row level security;
alter table public.repayment_schedules enable row level security;
alter table public.audit_log enable row level security;
alter table public.outbox enable row level security;
alter table public.inbound_events enable row level security;
alter table public.otp_challenges enable row level security;
-- outbox, inbound_events and otp_challenges get no policies and no grants: server only.

-- ---------------------------------------------------------------- helpers
create function public.owns_customer(p_customer_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.customers
    where id = p_customer_id and profile_id = (select auth.uid())
  )
$$;

create function public.owns_application(p_application_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a
    join public.customers c on c.id = a.customer_id
    where a.id = p_application_id and c.profile_id = (select auth.uid())
  )
$$;

-- LOTUS decides and IET runs the programme, so both read full application detail.
create function public.can_read_full_applications() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_staff_role() in ('iet_admin', 'lotus_officer'), false)
$$;

grant execute on function
  public.current_staff_role(),
  public.is_staff(),
  public.status_step_owner(public.application_status, public.application_status),
  public.owns_customer(uuid),
  public.owns_application(uuid),
  public.can_read_full_applications()
to authenticated;

-- ---------------------------------------------------------------- profiles
grant select on public.profiles to authenticated;
create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_select_admin on public.profiles for select to authenticated
  using (public.current_staff_role() = 'iet_admin');
-- Role changes and invitations are made by server code with the service role, never from a browser.

-- ---------------------------------------------------------------- customers and their records
grant select on public.customers, public.consents, public.eligibility_checks to authenticated;

create policy customers_select_own on public.customers for select to authenticated
  using (profile_id = (select auth.uid()));
create policy customers_select_staff on public.customers for select to authenticated
  using (public.can_read_full_applications());

create policy consents_select_own on public.consents for select to authenticated
  using (public.owns_customer(customer_id));
create policy consents_select_staff on public.consents for select to authenticated
  using (public.can_read_full_applications());

create policy eligibility_select_own on public.eligibility_checks for select to authenticated
  using (customer_id is not null and public.owns_customer(customer_id));
create policy eligibility_select_staff on public.eligibility_checks for select to authenticated
  using (public.can_read_full_applications());

-- ---------------------------------------------------------------- catalogue
grant select on public.devices, public.device_prices, public.locations to anon, authenticated;
grant insert, update, delete on public.devices, public.device_prices, public.locations to authenticated;

create policy devices_public_read on public.devices for select to anon, authenticated
  using (active);
create policy device_prices_public_read on public.device_prices for select to anon, authenticated
  using (effective_to is null);
create policy locations_public_read on public.locations for select to anon, authenticated
  using (active);

create policy devices_admin on public.devices for all to authenticated
  using (public.current_staff_role() = 'iet_admin') with check (public.current_staff_role() = 'iet_admin');
create policy device_prices_admin on public.device_prices for all to authenticated
  using (public.current_staff_role() = 'iet_admin') with check (public.current_staff_role() = 'iet_admin');
create policy locations_admin on public.locations for all to authenticated
  using (public.current_staff_role() = 'iet_admin') with check (public.current_staff_role() = 'iet_admin');

grant select on public.pricing_rules to authenticated;
create policy pricing_rules_staff on public.pricing_rules for select to authenticated
  using (public.can_read_full_applications());

-- ---------------------------------------------------------------- applications
grant select on public.applications, public.application_items, public.application_events to authenticated;
grant select, insert on public.application_notes to authenticated;
grant select on public.repayment_schedules to authenticated;

create policy applications_select_own on public.applications for select to authenticated
  using (public.owns_customer(customer_id));
create policy applications_select_staff on public.applications for select to authenticated
  using (public.can_read_full_applications());

create policy items_select_own on public.application_items for select to authenticated
  using (public.owns_application(application_id));
create policy items_select_staff on public.application_items for select to authenticated
  using (public.can_read_full_applications());

create policy events_select_own on public.application_events for select to authenticated
  using (public.owns_application(application_id));
create policy events_select_staff on public.application_events for select to authenticated
  using (public.can_read_full_applications());

create policy notes_select_staff on public.application_notes for select to authenticated
  using (public.can_read_full_applications());
create policy notes_insert_staff on public.application_notes for insert to authenticated
  with check (public.can_read_full_applications() and author_id = (select auth.uid()));

create policy schedules_select_own on public.repayment_schedules for select to authenticated
  using (public.owns_application(application_id));
create policy schedules_select_staff on public.repayment_schedules for select to authenticated
  using (public.can_read_full_applications());

-- No UPDATE or DELETE policy exists on applications: staff move an application only through
-- advance_application(), which the status guard trigger checks against the caller's role.
create function public.advance_application(
  p_application_id uuid,
  p_to public.application_status,
  p_note text default null
) returns public.application_status
language plpgsql security definer set search_path = '' as $$
declare
  result public.application_status;
begin
  if not public.is_staff() then
    raise exception 'Staff access required' using errcode = 'insufficient_privilege';
  end if;

  update public.applications set status = p_to where id = p_application_id returning status into result;
  if not found then
    raise exception 'Application not found' using errcode = 'no_data_found';
  end if;

  if p_note is not null and length(trim(p_note)) > 0 then
    insert into public.application_notes (application_id, author_id, body)
    values (p_application_id, (select auth.uid()), p_note);
  end if;
  return result;
end $$;
grant execute on function public.advance_application(uuid, public.application_status, text) to authenticated;

-- ---------------------------------------------------------------- masked access for T2 and partnerships
-- These roles cannot read the base tables. They read this view, which hides identity.
create function public.mask_name(p_name text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(
    (select string_agg(left(word, 1) || repeat('*', greatest(length(word) - 1, 2)), ' ')
       from unnest(string_to_array(trim(p_name), ' ')) as word where word <> ''),
    '')
$$;

create function public.mask_phone(p_phone text) returns text
language sql immutable set search_path = '' as $$
  select case when length(p_phone) >= 7
              then left(p_phone, 4) || repeat('*', length(p_phone) - 7) || right(p_phone, 3)
              else repeat('*', length(coalesce(p_phone, ''))) end
$$;
grant execute on function public.mask_name(text), public.mask_phone(text) to authenticated;

-- Runs with the view owner's rights (so it can read the base tables) and filters by role itself.
create view public.applications_masked with (security_invoker = false) as
select
  a.id,
  a.code,
  a.status,
  a.period_months,
  a.delivery,
  a.created_at,
  a.updated_at,
  public.mask_name(c.full_name) as customer_name,
  public.mask_phone(c.phone) as customer_phone,
  c.state as customer_state
from public.applications a
join public.customers c on c.id = a.customer_id
where public.current_staff_role() in ('t2_desk', 'partnerships');

grant select on public.applications_masked to authenticated;

-- ---------------------------------------------------------------- programme tables
grant select on public.organisations, public.champions, public.referrals to authenticated;
grant insert, update, delete on public.organisations, public.champions to authenticated;
grant select, insert, update, delete on public.organisation_codes to authenticated;
grant select, update on public.leads to authenticated;

create policy organisations_read on public.organisations for select to authenticated
  using (public.current_staff_role() in ('iet_admin', 'lotus_officer', 'partnerships'));
create policy organisations_admin on public.organisations for all to authenticated
  using (public.current_staff_role() = 'iet_admin') with check (public.current_staff_role() = 'iet_admin');

create policy organisation_codes_admin on public.organisation_codes for all to authenticated
  using (public.current_staff_role() = 'iet_admin') with check (public.current_staff_role() = 'iet_admin');

create policy champions_read on public.champions for select to authenticated
  using (public.current_staff_role() in ('iet_admin', 'partnerships'));
create policy champions_admin on public.champions for all to authenticated
  using (public.current_staff_role() = 'iet_admin') with check (public.current_staff_role() = 'iet_admin');

create policy referrals_read on public.referrals for select to authenticated
  using (public.current_staff_role() in ('iet_admin', 'partnerships'));

create policy leads_read on public.leads for select to authenticated
  using (public.current_staff_role() in ('iet_admin', 'partnerships'));
create policy leads_update on public.leads for update to authenticated
  using (public.current_staff_role() in ('iet_admin', 'partnerships'))
  with check (public.current_staff_role() in ('iet_admin', 'partnerships'));

-- ---------------------------------------------------------------- audit log
grant select on public.audit_log to authenticated;
create policy audit_log_admin_read on public.audit_log for select to authenticated
  using (public.current_staff_role() = 'iet_admin');

-- ---------------------------------------------------------------- final lock on functions
-- Functions created in this and earlier migrations: nothing is callable by the public or anon
-- unless granted above (anon needs no functions: its only policies are plain expressions).
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to service_role;
