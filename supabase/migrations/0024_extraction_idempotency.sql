-- Idempotent source-row identity for extraction retries.
-- Existing ledger rows are untouched; only newly imported rows receive a fingerprint.
alter table public.financial_transactions
  add column if not exists source_fingerprint text;

create unique index if not exists financial_transactions_workspace_source_fingerprint_uidx
  on public.financial_transactions(workspace_id, source_fingerprint)
  where source_fingerprint is not null;

create index if not exists financial_transactions_workspace_verified_date_idx
  on public.financial_transactions(workspace_id, review_status, transaction_date desc);
