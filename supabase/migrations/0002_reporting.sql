-- Billora finance/reporting foundation.
-- Safe to apply after 0001_initial_schema.sql.
create table public.monthly_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  period_start date not null,
  period_end date not null,
  currency char(3) not null,
  report_version integer not null default 1 check (report_version > 0),
  methodology jsonb not null default '{}'::jsonb,
  totals jsonb not null default '{}'::jsonb,
  report_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (workspace_id, period_start, period_end, currency, report_version),
  check (period_end >= period_start)
);

create index monthly_reports_workspace_period_idx
  on public.monthly_reports(workspace_id, period_start desc);

alter table public.monthly_reports enable row level security;

create policy "workspace members can read saved reports" on public.monthly_reports
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "workspace editors can create saved reports" on public.monthly_reports
  for insert to authenticated with check (
    created_by = (select auth.uid())
    and public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[])
  );
create policy "workspace admins can delete saved reports" on public.monthly_reports
  for delete to authenticated using (
    public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])
  );

-- Keep common report lookups fast as the ledger grows.
create index transactions_workspace_kind_date_idx
  on public.financial_transactions(workspace_id, kind, transaction_date desc);
create index transactions_workspace_review_idx
  on public.financial_transactions(workspace_id, review_status);
create index documents_workspace_vendor_idx
  on public.documents(workspace_id, vendor_name);
