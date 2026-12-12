-- Persist Gmail pagination state so a mailbox can be imported in safe, resumable batches.
alter table public.gmail_connections
  add column if not exists sync_page_token text,
  add column if not exists sync_query text;

-- The cursor is server-only. Existing column-level SELECT grants intentionally
-- do not expose these new fields to authenticated browser clients.
