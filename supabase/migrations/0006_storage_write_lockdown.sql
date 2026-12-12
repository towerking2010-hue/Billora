-- Browser clients may read via signed URLs but all writes go through authenticated server routes.
drop policy if exists "workspace editors can upload stored documents" on storage.objects;
drop policy if exists "workspace editors can update stored documents" on storage.objects;
drop policy if exists "workspace admins can delete stored documents" on storage.objects;
