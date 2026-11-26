-- Asking for the status an application already has is a mistake (a double click, a stale screen),
-- not a successful step. Refuse it instead of silently succeeding.
create or replace function public.advance_application(
  p_application_id uuid,
  p_to public.application_status,
  p_note text default null
) returns public.application_status
language plpgsql security definer set search_path = '' as $$
declare
  current_status public.application_status;
  result public.application_status;
begin
  if not public.is_staff() then
    raise exception 'Staff access required' using errcode = 'insufficient_privilege';
  end if;

  select status into current_status from public.applications where id = p_application_id for update;
  if not found then
    raise exception 'Application not found' using errcode = 'no_data_found';
  end if;
  if current_status = p_to then
    raise exception 'Application is already %', p_to using errcode = 'check_violation';
  end if;

  update public.applications set status = p_to where id = p_application_id returning status into result;

  if p_note is not null and length(trim(p_note)) > 0 then
    insert into public.application_notes (application_id, author_id, body)
    values (p_application_id, (select auth.uid()), p_note);
  end if;
  return result;
end $$;
