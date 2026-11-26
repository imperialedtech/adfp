-- Phone numbers are now stored canonically (+234...). Mask the local form (0803*****290) so the
-- visible prefix is the network, not the country code.
create or replace function public.mask_phone(p_phone text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_phone like '+234%' then public.mask_phone('0' || substr(p_phone, 5))
    when length(p_phone) >= 7 then left(p_phone, 4) || repeat('*', length(p_phone) - 7) || right(p_phone, 3)
    else repeat('*', length(coalesce(p_phone, ''))) end
$$;
