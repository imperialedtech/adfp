-- Rate limiting for public actions (login, applications, public forms).
-- Callers pass an already-hashed key (never a raw phone number or IP). Only the server (service role) can use it.

create table public.rate_limit_events (
  id bigint generated always as identity primary key,
  bucket text not null,
  key_hash text not null,
  created_at timestamptz not null default now()
);
create index rate_limit_events_lookup on public.rate_limit_events (bucket, key_hash, created_at desc);
alter table public.rate_limit_events enable row level security;
revoke all on table public.rate_limit_events from anon, authenticated;

-- Records one attempt and returns true if it is within the limit; returns false (recording nothing) if over.
create function public.take_rate_limit(p_bucket text, p_key_hash text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  used integer;
begin
  -- Serialise concurrent attempts for the same key so two requests cannot both slip under the limit.
  perform pg_advisory_xact_lock(hashtextextended(p_bucket || ':' || p_key_hash, 0));
  select count(*) into used from public.rate_limit_events
    where bucket = p_bucket and key_hash = p_key_hash
      and created_at > now() - make_interval(secs => p_window_seconds);
  if used >= p_max then
    return false;
  end if;
  insert into public.rate_limit_events (bucket, key_hash) values (p_bucket, p_key_hash);
  -- Housekeeping: now and then, drop events older than two days.
  if random() < 0.02 then
    delete from public.rate_limit_events where created_at < now() - interval '2 days';
  end if;
  return true;
end;
$$;
revoke all on function public.take_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, text, integer, integer) to service_role;
