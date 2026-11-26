-- Rules the database enforces on its own, as a second lock behind src/domain and the service layer.

-- ---------------------------------------------------------------- application codes
-- Unguessable, easy to read aloud: no I, O, 0 or 1. Used for "track by code".
create function public.generate_application_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
begin
  loop
    candidate := 'ADFP-';
    for i in 1..6 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.applications where code = candidate);
  end loop;
  return candidate;
end $$;

alter table public.applications alter column code set default public.generate_application_code();

-- ---------------------------------------------------------------- identity helpers
-- SECURITY DEFINER so policies can read the caller's profile without recursing into
-- profiles' own RLS. The role always comes from the database, never from the browser.
create function public.current_staff_role() returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select staff_role from public.profiles
  where id = (select auth.uid()) and kind = 'staff' and not disabled
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.current_staff_role() is not null
$$;

-- ---------------------------------------------------------------- status workflow guard
-- Mirrors STEPS in src/domain/status.ts: each step is owned by exactly one role.
create function public.status_step_owner(from_status public.application_status, to_status public.application_status)
returns public.staff_role
language sql immutable set search_path = '' as $$
  select case
    when from_status = 'with_lotus'       and to_status in ('approved', 'declined') then 'lotus_officer'
    when from_status = 'approved'         and to_status = 'device_setup'            then 'iet_admin'
    when from_status = 'device_setup'     and to_status = 'sim_active'              then 't2_desk'
    when from_status = 'sim_active'       and to_status = 'out_for_delivery'        then 'iet_admin'
    when from_status = 'out_for_delivery' and to_status = 'delivered'               then 'iet_admin'
  end::public.staff_role
$$;

create function public.guard_application_status() returns trigger
language plpgsql set search_path = '' as $$
declare
  owner public.staff_role;
  actor public.staff_role;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  owner := public.status_step_owner(old.status, new.status);
  if owner is null then
    raise exception 'Illegal status change: % -> %', old.status, new.status using errcode = 'check_violation';
  end if;

  -- A signed-in staff session must hold the owning role. Trusted server code (service role,
  -- no auth.uid()) is checked by the service layer, which records the acting role itself.
  if (select auth.uid()) is not null then
    actor := public.current_staff_role();
    if actor is distinct from owner then
      raise exception 'Role % may not move an application from % to %',
        coalesce(actor::text, 'none'), old.status, new.status using errcode = 'insufficient_privilege';
    end if;
  end if;
  return new;
end $$;

create trigger applications_guard_status before update of status on public.applications
  for each row execute function public.guard_application_status();

-- Every status change (and the first status) lands in the append-only history.
create function public.record_application_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.application_events (application_id, from_status, to_status, actor_id, actor_role, source)
  values (
    new.id,
    case when tg_op = 'UPDATE' then old.status end,
    new.status,
    (select auth.uid()),
    public.current_staff_role(),
    case when (select auth.uid()) is null then 'server' else 'portal' end
  );
  return new;
end $$;

create trigger applications_record_insert after insert on public.applications
  for each row execute function public.record_application_event();
create trigger applications_record_update after update of status on public.applications
  for each row when (old.status is distinct from new.status)
  execute function public.record_application_event();

-- ---------------------------------------------------------------- append-only tables
create function public.refuse_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception '% is append-only', tg_table_name using errcode = 'insufficient_privilege';
end $$;

create trigger application_events_append_only before update or delete on public.application_events
  for each row execute function public.refuse_change();
create trigger application_events_no_truncate before truncate on public.application_events
  for each statement execute function public.refuse_change();
create trigger audit_log_append_only before update or delete on public.audit_log
  for each row execute function public.refuse_change();
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function public.refuse_change();

-- ---------------------------------------------------------------- price history
-- Inserting a new current price closes the previous one, so history is never overwritten.
create function public.close_previous_price() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.effective_to is null then
    update public.device_prices
       set effective_to = new.effective_from
     where device_id = new.device_id and effective_to is null;
  end if;
  return new;
end $$;

create trigger device_prices_close_previous before insert on public.device_prices
  for each row execute function public.close_previous_price();
