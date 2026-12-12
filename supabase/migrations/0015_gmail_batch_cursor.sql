alter table public.gmail_connections
 add column if not exists sync_page_token text,
 add column if not exists sync_query text;
