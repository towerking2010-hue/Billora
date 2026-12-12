-- Gmail read-only integration. Tokens are encrypted server-side and never readable by browser roles.
create table public.gmail_connections (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 connected_by uuid not null references auth.users(id),
 email_address text not null,
 refresh_token_ciphertext text not null,
 refresh_token_iv text not null,
 refresh_token_tag text not null,
 scopes text[] not null default '{}',
 status text not null default 'connected' check(status in ('connected','needs_reauth','error')),
 connected_at timestamptz not null default now(),
 last_sync_at timestamptz,
 last_error text,
 unique(workspace_id,email_address)
);
create index gmail_connections_workspace_idx on public.gmail_connections(workspace_id);
alter table public.gmail_connections enable row level security;
revoke all on public.gmail_connections from anon, authenticated;
grant select(id,workspace_id,email_address,scopes,status,connected_at,last_sync_at,last_error)
 on public.gmail_connections to authenticated;
create policy "workspace members can view gmail connection status" on public.gmail_connections
 for select to authenticated using(public.is_workspace_member(workspace_id));

create table public.email_imports (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 connection_id uuid references public.gmail_connections(id) on delete set null,
 gmail_message_id text not null,
 email_subject text,
 sender text,
 snippet text,
 message_date timestamptz,
 attachment_count integer not null default 0,
 import_status text not null default 'imported' check(import_status in ('imported','needs_review','error')),
 created_at timestamptz not null default now(),
 unique(workspace_id,gmail_message_id)
);
create index email_imports_workspace_date_idx on public.email_imports(workspace_id,message_date desc);
alter table public.email_imports enable row level security;
create policy "workspace members can read imported email records" on public.email_imports
 for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "workspace editors can create imported email records" on public.email_imports
 for insert to authenticated with check(public.has_workspace_role(workspace_id,array['owner','admin','member']::public.workspace_role[]));
create policy "workspace editors can update imported email records" on public.email_imports
 for update to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin','member']::public.workspace_role[]))
 with check(public.has_workspace_role(workspace_id,array['owner','admin','member']::public.workspace_role[]));

create unique index documents_workspace_sha256_unique
 on public.documents(workspace_id,sha256) where sha256 is not null;
create unique index documents_workspace_source_reference_unique
 on public.documents(workspace_id,source_reference) where source_reference is not null;
