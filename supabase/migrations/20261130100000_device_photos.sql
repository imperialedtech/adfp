-- Device photos uploaded from the partner portal.
-- Photos live in a public Storage bucket (the website shows them to everyone). Uploads are made by the
-- server with the service role after it has checked the signed-in staff role, so no upload policies are granted.

alter table public.devices add column image_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('device-images', 'device-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
