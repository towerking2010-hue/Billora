alter table public.gmail_connections
  add column if not exists historical_sync_page_token text,
  add column if not exists historical_sync_query text;
