-- Phase 3: staff security.
--   1. Staff privileges only apply to a session that passed two-factor (aal2).
--   2. Staff can write to the audit log only through log_audit(), never directly.
--   3. The masked view for T2 and partnerships also shows which devices an application is for.

-- ---------------------------------------------------------------- 1. two-factor gate
-- Every RLS policy and guard asks current_staff_role(), so a password-only session (aal1)
-- is a staff member with no powers until the authenticator code is entered.
create or replace function public.current_staff_role() returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select staff_role from public.profiles
  where id = (select auth.uid()) and kind = 'staff' and not disabled
    and (select auth.jwt() ->> 'aal') = 'aal2'
$$;

-- ---------------------------------------------------------------- 2. audit log
create function public.log_audit(p_action text, p_entity text, p_entity_id text default null, p_detail jsonb default '{}'::jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'Staff access required' using errcode = 'insufficient_privilege';
  end if;
  insert into public.audit_log (actor_id, actor_role, action, entity, entity_id, detail)
  values ((select auth.uid()), public.current_staff_role(), p_action, p_entity, p_entity_id, coalesce(p_detail, '{}'::jsonb));
end $$;
revoke all on function public.log_audit(text, text, text, jsonb) from public, anon;
grant execute on function public.log_audit(text, text, text, jsonb) to authenticated, service_role;

-- ---------------------------------------------------------------- 3. masked view with devices
create or replace view public.applications_masked with (security_invoker = false) as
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
  c.state as customer_state,
  (select string_agg(d.name, ', ' order by d.name)
     from public.application_items i join public.devices d on d.id = i.device_id
    where i.application_id = a.id) as device_names
from public.applications a
join public.customers c on c.id = a.customer_id
where public.current_staff_role() in ('t2_desk', 'partnerships');
