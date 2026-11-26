-- ADFP core schema (version 1). Plain Postgres, portable: the only Supabase-specific
-- reference is auth.users (profiles.id), which is replaced behind AuthService at migration.
-- Money is stored as whole naira (integers), matching src/domain/pricing.ts.
-- No BVN, ID number or bank details are ever stored (docs/technical-plan.md, section 5).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- enums
create type public.staff_role as enum ('iet_admin', 'lotus_officer', 't2_desk', 'partnerships');
create type public.profile_kind as enum ('customer', 'staff');
create type public.device_category as enum ('phone', 'tablet', 'laptop', 'business');
create type public.stock_status as enum ('in_stock', 'out_of_stock', 'coming_soon');
-- Mirrors STATUSES in src/domain/status.ts.
create type public.application_status as enum (
  'with_lotus', 'approved', 'device_setup', 'sim_active', 'out_for_delivery', 'delivered', 'declined'
);
create type public.delivery_method as enum ('delivery', 'collection');
create type public.eligibility_result as enum ('eligible', 'waitlist');
create type public.lead_kind as enum ('support', 'quote', 'device_interest', 'waitlist');
create type public.organisation_status as enum ('pending', 'active', 'suspended');
create type public.outbox_status as enum ('pending', 'sent', 'failed');

-- ---------------------------------------------------------------- shared helpers
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------- people and access
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  kind public.profile_kind not null default 'customer',
  staff_role public.staff_role,
  display_name text not null default '',
  organisation text,
  disabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_staff_role_matches_kind check ((kind = 'staff') = (staff_role is not null))
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles (id) on delete set null,
  full_name text not null check (length(trim(full_name)) > 0),
  phone text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  phone_verified_at timestamptz,
  email text,
  state text,
  address text,
  earning_type text,
  employer_or_business text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customers_phone_idx on public.customers (phone);
create trigger customers_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  purpose text not null,
  text_version text not null,
  granted_at timestamptz not null default now()
);
create index consents_customer_idx on public.consents (customer_id);

-- ---------------------------------------------------------------- catalogue
create table public.devices (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  category public.device_category not null,
  category_label text not null,
  name text not null,
  short_description text not null default '',
  flag text,
  flag_color text,
  tint_color text,
  image_key text,
  specs jsonb not null default '[]'::jsonb,
  good_for text[] not null default '{}',
  retail boolean not null default true,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger devices_updated_at before update on public.devices
  for each row execute function public.set_updated_at();

-- Price history is kept: a price change closes the current row and inserts a new one.
create table public.device_prices (
  id uuid primary key default gen_random_uuid(),
  device_id text not null references public.devices (id) on delete cascade,
  price_naira integer not null default 0 check (price_naira >= 0),
  was_price_naira integer check (was_price_naira is null or was_price_naira >= 0),
  monthly24_naira integer not null default 0 check (monthly24_naira >= 0),
  fixed_monthly boolean not null default false,
  stock public.stock_status not null default 'coming_soon',
  availability_note text,
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  created_at timestamptz not null default now(),
  check (effective_to is null or effective_to > effective_from)
);
create unique index device_prices_one_current on public.device_prices (device_id) where effective_to is null;

-- Placeholder until LOTUS confirms rates (partner items L3, I2).
create table public.pricing_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  yearly_rate numeric(6, 4) not null check (yearly_rate >= 0),
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  notes text
);

-- ---------------------------------------------------------------- programme
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('t2_shop', 'lotus_branch', 'iet_hub')),
  name text not null,
  state text not null,
  address text,
  active boolean not null default true
);

create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  name text not null,
  org_type text,
  contact_name text,
  contact_phone text,
  size_band text,
  repayment_route text,
  status public.organisation_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger organisations_updated_at before update on public.organisations
  for each row execute function public.set_updated_at();

create table public.organisation_codes (
  code text primary key,
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.champions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  full_name text not null,
  phone text,
  organisation_id uuid references public.organisations (id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  kind public.lead_kind not null,
  name text,
  phone text,
  email text,
  message text,
  device_id text references public.devices (id) on delete set null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- applications
create table public.eligibility_checks (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers (id) on delete set null,
  answers jsonb not null,
  result public.eligibility_result not null,
  created_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_id uuid not null references public.customers (id) on delete restrict,
  organisation_id uuid references public.organisations (id) on delete set null,
  champion_id uuid references public.champions (id) on delete set null,
  eligibility_check_id uuid references public.eligibility_checks (id) on delete set null,
  repayment_route text not null,
  period_months integer not null check (period_months in (12, 18, 24)),
  delivery public.delivery_method not null,
  delivery_address text,
  location_id uuid references public.locations (id) on delete set null,
  status public.application_status not null default 'with_lotus',
  lotus_reference text,
  t2_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (delivery <> 'delivery' or delivery_address is not null),
  check (delivery <> 'collection' or location_id is not null)
);
create index applications_customer_idx on public.applications (customer_id);
create index applications_status_idx on public.applications (status);
create trigger applications_updated_at before update on public.applications
  for each row execute function public.set_updated_at();

-- Price is snapshotted so later price changes never rewrite history.
create table public.application_items (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  device_id text not null references public.devices (id) on delete restrict,
  quantity integer not null default 1 check (quantity > 0),
  price_naira integer not null check (price_naira >= 0),
  monthly_naira integer not null check (monthly_naira >= 0)
);
create index application_items_application_idx on public.application_items (application_id);

-- Append-only audit trail. Enforced again in the guard migration.
create table public.application_events (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications (id) on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  actor_id uuid,
  actor_role public.staff_role,
  source text not null default 'portal',
  note text,
  created_at timestamptz not null default now()
);
create index application_events_application_idx on public.application_events (application_id, created_at);

create table public.application_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id uuid,
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);
create index application_notes_application_idx on public.application_notes (application_id);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  champion_id uuid not null references public.champions (id) on delete cascade,
  application_id uuid not null unique references public.applications (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.repayment_schedules (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  installment_no integer not null check (installment_no > 0),
  due_date date not null,
  amount_naira integer not null check (amount_naira >= 0),
  paid_at timestamptz,
  unique (application_id, installment_no)
);

-- ---------------------------------------------------------------- platform
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  actor_role public.staff_role,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.outbox (
  id uuid primary key default gen_random_uuid(),
  target text not null check (target in ('lotus', 't2', 'sms')),
  idempotency_key text not null unique,
  payload jsonb not null,
  status public.outbox_status not null default 'pending',
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index outbox_due_idx on public.outbox (next_attempt_at) where status = 'pending';
create trigger outbox_updated_at before update on public.outbox
  for each row execute function public.set_updated_at();

create table public.inbound_events (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('lotus', 't2', 'sms')),
  external_id text,
  payload jsonb not null,
  processed_at timestamptz,
  received_at timestamptz not null default now(),
  unique (source, external_id)
);

create table public.otp_challenges (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index otp_challenges_phone_idx on public.otp_challenges (phone, created_at desc);
