-- A price replaced within the same transaction that created it has a zero-length validity
-- period. Allow that instead of failing the second insert.
alter table public.device_prices drop constraint device_prices_check;
alter table public.device_prices
  add constraint device_prices_period_valid check (effective_to is null or effective_to >= effective_from);
