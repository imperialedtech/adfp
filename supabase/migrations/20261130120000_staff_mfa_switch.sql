-- Two-factor sign-in for staff becomes a switch instead of a hard rule.
-- The setting lives in the database so the website and the database rules always agree.
-- It is OFF for now (password sign-in only). Turn it back on with:  npm run staff:mfa on
-- If the setting is ever missing, two-factor is treated as REQUIRED (the safe default).

create table public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
revoke all on table public.app_settings from anon, authenticated;

insert into public.app_settings (key, value) values ('staff_mfa_required', 'false');

create function public.staff_mfa_required() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select value from public.app_settings where key = 'staff_mfa_required'), 'true') = 'true'
$$;
revoke all on function public.staff_mfa_required() from public, anon;
grant execute on function public.staff_mfa_required() to authenticated, service_role;

create or replace function public.current_staff_role() returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select staff_role from public.profiles
  where id = (select auth.uid()) and kind = 'staff' and not disabled
    and (not public.staff_mfa_required() or (select auth.jwt() ->> 'aal') = 'aal2')
$$;
