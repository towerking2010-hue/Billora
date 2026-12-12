-- Tighten workspace creation and prevent cross-workspace record references.
-- Additional workspaces must be created through the atomic create_workspace RPC.
drop policy if exists "authenticated users can create workspaces" on public.workspaces;

alter table public.profiles
  add constraint profiles_currency_code_check check (preferred_currency::text ~ '^[A-Z]{3}$') not valid;
alter table public.workspaces
  add constraint workspaces_currency_code_check check (base_currency::text ~ '^[A-Z]{3}$') not valid;
alter table public.projects
  add constraint projects_currency_code_check check (currency::text ~ '^[A-Z]{3}$') not valid,
  add constraint projects_budget_nonnegative_check check (budget_amount is null or budget_amount >= 0) not valid;
alter table public.documents
  add constraint documents_currency_code_check check (currency is null or currency::text ~ '^[A-Z]{3}$') not valid,
  add constraint documents_total_nonnegative_check check (total_amount is null or total_amount >= 0) not valid;
alter table public.financial_transactions
  add constraint transactions_currency_code_check check (currency::text ~ '^[A-Z]{3}$') not valid,
  add constraint transactions_description_nonempty_check check (length(trim(description)) > 0) not valid;

alter table public.monthly_reports
  add constraint monthly_reports_currency_code_check check (currency::text ~ '^[A-Z]{3}
alter table public.workspaces validate constraint workspaces_currency_code_check;
alter table public.projects validate constraint projects_currency_code_check;
alter table public.projects validate constraint projects_budget_nonnegative_check;
alter table public.documents validate constraint documents_currency_code_check;
alter table public.documents validate constraint documents_total_nonnegative_check;
alter table public.financial_transactions validate constraint transactions_currency_code_check;
alter table public.financial_transactions validate constraint transactions_description_nonempty_check;
alter table public.monthly_reports validate constraint monthly_reports_currency_code_check;
alter table public.project_reports validate constraint project_reports_currency_code_check;

create or replace function public.enforce_workspace_reference_integrity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'documents' then
    if tg_op = 'UPDATE' and (
      new.workspace_id <> old.workspace_id
      or new.uploaded_by <> old.uploaded_by
      or new.storage_path <> old.storage_path
    ) then
      raise exception 'Document ownership and storage location are immutable';
    end if;
    if new.project_id is not null and not exists (
      select 1 from public.projects p
      where p.id = new.project_id and p.workspace_id = new.workspace_id
    ) then
      raise exception 'Document project must belong to the same workspace';
    end if;
  elsif tg_table_name = 'financial_transactions' then
    if tg_op = 'UPDATE' and (
      new.workspace_id <> old.workspace_id
      or new.created_by <> old.created_by
    ) then
      raise exception 'Transaction ownership is immutable';
    end if;
    if new.project_id is not null and not exists (
      select 1 from public.projects p
      where p.id = new.project_id and p.workspace_id = new.workspace_id
    ) then
      raise exception 'Transaction project must belong to the same workspace';
    end if;
    if new.document_id is not null and not exists (
      select 1 from public.documents d
      where d.id = new.document_id and d.workspace_id = new.workspace_id
    ) then
      raise exception 'Transaction evidence must belong to the same workspace';
    end if;
  elsif tg_table_name = 'projects' then
    if tg_op = 'UPDATE' and (
      new.workspace_id <> old.workspace_id
      or new.created_by <> old.created_by
    ) then
      raise exception 'Project ownership is immutable';
    end if;
  elsif tg_table_name = 'monthly_reports' then
    if new.pdf_document_id is not null and not exists (
      select 1 from public.documents d
      where d.id = new.pdf_document_id and d.workspace_id = new.workspace_id
    ) then
      raise exception 'Monthly report PDF must belong to the same workspace';
    end if;
  elsif tg_table_name = 'project_reports' then
    if not exists (
      select 1 from public.projects p
      where p.id = new.project_id and p.workspace_id = new.workspace_id
    ) then
      raise exception 'Project report must belong to the same workspace as its project';
    end if;
    if new.pdf_document_id is not null and not exists (
      select 1 from public.documents d
      where d.id = new.pdf_document_id and d.workspace_id = new.workspace_id
    ) then
      raise exception 'Project report PDF must belong to the same workspace';
    end if;
  end if;
  return new;
end;
$$;

create trigger documents_workspace_integrity
  before insert or update on public.documents
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger transactions_workspace_integrity
  before insert or update on public.financial_transactions
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger projects_workspace_integrity
  before update on public.projects
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger monthly_reports_workspace_integrity
  before insert or update on public.monthly_reports
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger project_reports_workspace_integrity
  before insert or update on public.project_reports
  for each row execute function public.enforce_workspace_reference_integrity();
) not valid;
alter table public.project_reports
  add constraint project_reports_currency_code_check check (currency::text ~ '^[A-Z]{3}
alter table public.workspaces validate constraint workspaces_currency_code_check;
alter table public.projects validate constraint projects_currency_code_check;
alter table public.projects validate constraint projects_budget_nonnegative_check;
alter table public.documents validate constraint documents_currency_code_check;
alter table public.documents validate constraint documents_total_nonnegative_check;
alter table public.financial_transactions validate constraint transactions_currency_code_check;
alter table public.financial_transactions validate constraint transactions_description_nonempty_check;

create or replace function public.enforce_workspace_reference_integrity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'documents' then
    if tg_op = 'UPDATE' and (
      new.workspace_id <> old.workspace_id
      or new.uploaded_by <> old.uploaded_by
      or new.storage_path <> old.storage_path
    ) then
      raise exception 'Document ownership and storage location are immutable';
    end if;
    if new.project_id is not null and not exists (
      select 1 from public.projects p
      where p.id = new.project_id and p.workspace_id = new.workspace_id
    ) then
      raise exception 'Document project must belong to the same workspace';
    end if;
  elsif tg_table_name = 'financial_transactions' then
    if tg_op = 'UPDATE' and (
      new.workspace_id <> old.workspace_id
      or new.created_by <> old.created_by
    ) then
      raise exception 'Transaction ownership is immutable';
    end if;
    if new.project_id is not null and not exists (
      select 1 from public.projects p
      where p.id = new.project_id and p.workspace_id = new.workspace_id
    ) then
      raise exception 'Transaction project must belong to the same workspace';
    end if;
    if new.document_id is not null and not exists (
      select 1 from public.documents d
      where d.id = new.document_id and d.workspace_id = new.workspace_id
    ) then
      raise exception 'Transaction evidence must belong to the same workspace';
    end if;
  elsif tg_table_name = 'projects' then
    if tg_op = 'UPDATE' and (
      new.workspace_id <> old.workspace_id
      or new.created_by <> old.created_by
    ) then
      raise exception 'Project ownership is immutable';
    end if;
  elsif tg_table_name = 'project_reports' then
    if not exists (
      select 1 from public.projects p
      where p.id = new.project_id and p.workspace_id = new.workspace_id
    ) then
      raise exception 'Project report must belong to the same workspace as its project';
    end if;
    if new.pdf_document_id is not null and not exists (
      select 1 from public.documents d
      where d.id = new.pdf_document_id and d.workspace_id = new.workspace_id
    ) then
      raise exception 'Project report PDF must belong to the same workspace';
    end if;
  end if;
  return new;
end;
$$;

create trigger documents_workspace_integrity
  before insert or update on public.documents
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger transactions_workspace_integrity
  before insert or update on public.financial_transactions
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger projects_workspace_integrity
  before update on public.projects
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger project_reports_workspace_integrity
  before insert or update on public.project_reports
  for each row execute function public.enforce_workspace_reference_integrity();
) not valid;
alter table public.profiles validate constraint profiles_currency_code_check;
alter table public.workspaces validate constraint workspaces_currency_code_check;
alter table public.projects validate constraint projects_currency_code_check;
alter table public.projects validate constraint projects_budget_nonnegative_check;
alter table public.documents validate constraint documents_currency_code_check;
alter table public.documents validate constraint documents_total_nonnegative_check;
alter table public.financial_transactions validate constraint transactions_currency_code_check;
alter table public.financial_transactions validate constraint transactions_description_nonempty_check;

create or replace function public.enforce_workspace_reference_integrity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'documents' then
    if tg_op = 'UPDATE' and (
      new.workspace_id <> old.workspace_id
      or new.uploaded_by <> old.uploaded_by
      or new.storage_path <> old.storage_path
    ) then
      raise exception 'Document ownership and storage location are immutable';
    end if;
    if new.project_id is not null and not exists (
      select 1 from public.projects p
      where p.id = new.project_id and p.workspace_id = new.workspace_id
    ) then
      raise exception 'Document project must belong to the same workspace';
    end if;
  elsif tg_table_name = 'financial_transactions' then
    if tg_op = 'UPDATE' and (
      new.workspace_id <> old.workspace_id
      or new.created_by <> old.created_by
    ) then
      raise exception 'Transaction ownership is immutable';
    end if;
    if new.project_id is not null and not exists (
      select 1 from public.projects p
      where p.id = new.project_id and p.workspace_id = new.workspace_id
    ) then
      raise exception 'Transaction project must belong to the same workspace';
    end if;
    if new.document_id is not null and not exists (
      select 1 from public.documents d
      where d.id = new.document_id and d.workspace_id = new.workspace_id
    ) then
      raise exception 'Transaction evidence must belong to the same workspace';
    end if;
  elsif tg_table_name = 'projects' then
    if tg_op = 'UPDATE' and (
      new.workspace_id <> old.workspace_id
      or new.created_by <> old.created_by
    ) then
      raise exception 'Project ownership is immutable';
    end if;
  elsif tg_table_name = 'project_reports' then
    if not exists (
      select 1 from public.projects p
      where p.id = new.project_id and p.workspace_id = new.workspace_id
    ) then
      raise exception 'Project report must belong to the same workspace as its project';
    end if;
    if new.pdf_document_id is not null and not exists (
      select 1 from public.documents d
      where d.id = new.pdf_document_id and d.workspace_id = new.workspace_id
    ) then
      raise exception 'Project report PDF must belong to the same workspace';
    end if;
  end if;
  return new;
end;
$$;

create trigger documents_workspace_integrity
  before insert or update on public.documents
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger transactions_workspace_integrity
  before insert or update on public.financial_transactions
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger projects_workspace_integrity
  before update on public.projects
  for each row execute function public.enforce_workspace_reference_integrity();
create trigger project_reports_workspace_integrity
  before insert or update on public.project_reports
  for each row execute function public.enforce_workspace_reference_integrity();
