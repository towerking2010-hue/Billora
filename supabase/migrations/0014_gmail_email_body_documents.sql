alter table public.email_imports add column if not exists body_text text;
update storage.buckets
 set allowed_mime_types=array_append(allowed_mime_types,'text/plain')
 where id='billora-documents'
   and not ('text/plain'=any(allowed_mime_types));
