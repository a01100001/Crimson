-- The record shelf. Run this AFTER 20261224000000_fokus.sql. It only adds
-- things and can be run twice. Until it has been run, songs stay on the phone
-- that they were added on; nothing else is affected.

-- A private box for the songs. They arrive encrypted, so what lies in here is
-- noise to anyone without the passphrase. They're kept out of the database so
-- that music can never fill up the room that the pill log needs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('songs', 'songs', false, 22020096, array['application/octet-stream'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Each couple has a folder of its own, and only the two of them can open it.
drop policy if exists songs_read on storage.objects;
create policy songs_read on storage.objects for select to authenticated
  using (bucket_id = 'songs' and (storage.foldername(name))[1] = public.my_couple()::text);
drop policy if exists songs_add on storage.objects;
create policy songs_add on storage.objects for insert to authenticated
  with check (bucket_id = 'songs' and (storage.foldername(name))[1] = public.my_couple()::text);
drop policy if exists songs_drop on storage.objects;
create policy songs_drop on storage.objects for delete to authenticated
  using (bucket_id = 'songs' and (storage.foldername(name))[1] = public.my_couple()::text);
