alter table public.documents
 add column if not exists extraction_status text not null default 'not_started'
   check(extraction_status in ('not_started','processing','completed','failed','unsupported')),
 add column if not exists extraction_error text,
 add column if not exists extracted_at timestamptz;
