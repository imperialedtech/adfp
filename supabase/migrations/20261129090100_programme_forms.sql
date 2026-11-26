-- Fields captured by the public organisation and Champion forms.
alter table public.organisations add column contact_email text;

alter table public.champions
  add column organisation_name text,
  add column state text,
  add column reach text;
-- New Champions start inactive and are activated by an IET administrator (the code works only when active).
alter table public.champions alter column active set default false;
