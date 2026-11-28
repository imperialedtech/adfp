-- Customer accounts: email and password, kept separate from staff logins (Supabase Auth).
-- Only the server touches these tables (service role); nothing is granted to the public API.
-- An account sees an application only when it has been linked with proof (application code plus the phone on it)
-- or when the application was made while signed in.

create table public.customer_accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  full_name text not null,
  password_hash text not null,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);
create unique index customer_accounts_email_key on public.customer_accounts (lower(email));

create table public.customer_account_applications (
  account_id uuid not null references public.customer_accounts (id) on delete cascade,
  application_id uuid not null references public.applications (id) on delete cascade,
  linked_at timestamptz not null default now(),
  primary key (account_id, application_id)
);
create index customer_account_applications_app on public.customer_account_applications (application_id);

alter table public.customer_accounts enable row level security;
alter table public.customer_account_applications enable row level security;
revoke all on table public.customer_accounts, public.customer_account_applications from anon, authenticated;
