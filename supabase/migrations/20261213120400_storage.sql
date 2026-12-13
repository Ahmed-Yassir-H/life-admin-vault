-- =============================================================================
-- 5. Private storage bucket for document photos
--
-- Path shape: <household_id>/<document_id>/<file_id>.<webp|jpg|png>
-- The first folder decides who may access the file, using the SAME helper
-- functions as the table policies, so the rules cannot drift apart.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'document-files',
  'document-files',
  false,                                        -- private: no public URLs
  5242880,                                      -- 5 MB, also checked in the app
  array['image/webp', 'image/jpeg', 'image/png'] -- never SVG or HTML
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Members read document photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'document-files'
    and private.storage_path_household(name) in (select private.my_households())
  );

-- Uploads must go into the folder of a document that really exists in
-- that household (RLS on documents also applies inside this check).
create policy "Members upload document photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'document-files'
    and private.storage_path_household(name) in (select private.my_households('member'))
    and exists (
      select 1
      from public.documents d
      where d.id = private.storage_path_document(name)
        and d.household_id = private.storage_path_household(name)
    )
  );

create policy "Members delete document photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'document-files'
    and private.storage_path_household(name) in (select private.my_households('member'))
  );

-- No UPDATE policy: files are never overwritten in place.
