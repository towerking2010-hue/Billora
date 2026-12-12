-- Billora initial multi-tenant schema.
-- Apply with the Supabase CLI or SQL editor after creating a Supabase project.
create extension if not exists pgcrypto;

create type public.workspace_kind as enum ('personal', 'business');
create type public.workspace_role as enum ('owner', 'admin', 'member', 'viewer');
create type public.document_kind as enum ('receipt', 'invoice', 'bank_statement', 'bill', 'contract', 'other');
create type public.transaction_kind as enum ('income', 'expense', 'transfer', 'refund', 'fee', 'adjustment');
create type public.review_state as enum ('needs_review', 'verified', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  preferred_currency char(3) not null default 'USD',
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  kind public.workspace_kind not null default 'personal',
  created_by uuid not null references auth.users(id),
  base_currency char(3) not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.workspace_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 160),
  description text,
  reference_code text,
  status text not null default 'active' check (status in ('active', 'on_hold', 'completed', 'archived')),
  budget_amount numeric(20, 4),
  currency char(3) not null default 'USD',
  start_date date,
  end_date date,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, reference_code)
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  uploaded_by uuid not null references auth.users(id),
  kind public.document_kind not null default 'other',
  original_filename text not null,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  sha256 text,
  document_date date,
  vendor_name text,
  total_amount numeric(20, 4),
  currency char(3),
  review_status public.review_state not null default 'needs_review',
  extraction_data jsonb not null default '{}'::jsonb,
  source_type text not null default 'upload' check (source_type in ('upload', 'gmail', 'camera', 'import')),
  source_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  document_id uuid references public.documents(id) on delete set null,
  created_by uuid not null references auth.users(id),
  kind public.transaction_kind not null,
  transaction_date date not null,
  description text not null,
  counterparty text,
  amount numeric(20, 4) not null check (amount >= 0),
  currency char(3) not null,
  category text,
  account_label text,
  is_internal_transfer boolean not null default false,
  review_status public.review_state not null default 'needs_review',
  source_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index workspace_members_user_idx on public.workspace_members(user_id);
create index projects_workspace_status_idx on public.projects(workspace_id, status);
create index documents_workspace_date_idx on public.documents(workspace_id, document_date desc);
create index documents_workspace_kind_idx on public.documents(workspace_id, kind);
create index transactions_workspace_date_idx on public.financial_transactions(workspace_id, transaction_date desc);
create index transactions_workspace_project_idx on public.financial_transactions(workspace_id, project_id);
create index audit_workspace_created_idx on public.audit_events(workspace_id, created_at desc);

-- New users receive a profile and a personal workspace automatically.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_workspace_id uuid;
  display_name text;
begin
  display_name := coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1));
  insert into public.profiles (id, full_name)
  values (new.id, display_name)
  on conflict (id) do nothing;

  insert into public.workspaces (name, kind, created_by)
  values (coalesce(nullif(trim(display_name), ''), 'My workspace'), 'personal', new.id)
  returning id into new_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_workspace_id, new.id, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Membership helper avoids recursive RLS policies on workspace_members.
create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace and wm.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_workspace_role(target_workspace uuid, allowed_roles public.workspace_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace
      and wm.user_id = (select auth.uid())
      and wm.role = any(allowed_roles)
  );
$$;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.documents enable row level security;
alter table public.financial_transactions enable row level security;
alter table public.audit_events enable row level security;

create policy "profiles are readable by their owner" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles are editable by their owner" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "members can read their workspaces" on public.workspaces
  for select to authenticated using (public.is_workspace_member(id));
create policy "owners and admins can update workspaces" on public.workspaces
  for update to authenticated using (public.has_workspace_role(id, array['owner','admin']::public.workspace_role[]))
  with check (public.has_workspace_role(id, array['owner','admin']::public.workspace_role[]));
create policy "authenticated users can create workspaces" on public.workspaces
  for insert to authenticated with check (created_by = (select auth.uid()));

create policy "members can read workspace membership" on public.workspace_members
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "owners and admins can add non-owner members" on public.workspace_members
  for insert to authenticated
  with check (
    role <> 'owner'
    and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])
  );
create policy "owners and admins can update non-owner members" on public.workspace_members
  for update to authenticated
  using (
    role <> 'owner'
    and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])
  )
  with check (
    role <> 'owner'
    and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])
  );
create policy "owners and admins can remove non-owner members" on public.workspace_members
  for delete to authenticated
  using (
    role <> 'owner'
    and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])
  );

create policy "workspace members can read projects" on public.projects
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "workspace editors can create projects" on public.projects
  for insert to authenticated with check (
    created_by = (select auth.uid()) and public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[])
  );
create policy "workspace editors can update projects" on public.projects
  for update to authenticated using (public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[]));
create policy "workspace admins can delete projects" on public.projects
  for delete to authenticated using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

create policy "workspace members can read documents" on public.documents
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "workspace editors can add documents" on public.documents
  for insert to authenticated with check (
    uploaded_by = (select auth.uid()) and public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[])
  );
create policy "workspace editors can update documents" on public.documents
  for update to authenticated using (public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[]));
create policy "workspace admins can delete documents" on public.documents
  for delete to authenticated using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

create policy "workspace members can read transactions" on public.financial_transactions
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "workspace editors can add transactions" on public.financial_transactions
  for insert to authenticated with check (
    created_by = (select auth.uid()) and public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[])
  );
create policy "workspace editors can update transactions" on public.financial_transactions
  for update to authenticated using (public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','member']::public.workspace_role[]));
create policy "workspace admins can delete transactions" on public.financial_transactions
  for delete to authenticated using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

create policy "workspace members can read audit events" on public.audit_events
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "workspace members can create audit events" on public.audit_events
  for insert to authenticated with check (actor_id = (select auth.uid()) and public.is_workspace_member(workspace_id));

-- Private document bucket. Object names must be workspace_id/uuid.ext.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('billora-documents', 'billora-documents', false, 26214400,
  array['application/pdf','image/jpeg','image/png','image/webp','text/csv','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel'])
on conflict (id) do nothing;

create policy "workspace members can read stored documents" on storage.objects
  for select to authenticated using (
    bucket_id = 'billora-documents'
    and public.is_workspace_member(((storage.foldername(name))[1])::uuid)
  );
create policy "workspace editors can upload stored documents" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'billora-documents'
    and public.has_workspace_role(((storage.foldername(name))[1])::uuid, array['owner','admin','member']::public.workspace_role[])
  );
create policy "workspace editors can update stored documents" on storage.objects
  for update to authenticated using (
    bucket_id = 'billora-documents'
    and public.has_workspace_role(((storage.foldername(name))[1])::uuid, array['owner','admin','member']::public.workspace_role[])
  ) with check (
    bucket_id = 'billora-documents'
    and public.has_workspace_role(((storage.foldername(name))[1])::uuid, array['owner','admin','member']::public.workspace_role[])
  );
create policy "workspace admins can delete stored documents" on storage.objects
  for delete to authenticated using (
    bucket_id = 'billora-documents'
    and public.has_workspace_role(((storage.foldername(name))[1])::uuid, array['owner','admin']::public.workspace_role[])
  );
