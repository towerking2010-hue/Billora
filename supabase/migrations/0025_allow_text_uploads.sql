-- Ensure the private vault accepts the supported TXT email exports as well as PDFs.
update storage.buckets
set allowed_mime_types = array['application/pdf','image/jpeg','image/png','image/webp','text/plain','text/csv','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel'],
    file_size_limit = 26214400
where id='billora-documents';
