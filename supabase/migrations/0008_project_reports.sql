create table public.project_reports (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 report_version integer not null default 1 check(report_version>0),
 pdf_document_id uuid references public.documents(id) on delete set null,
 currency char(3) not null,
 totals jsonb not null default '{}'::jsonb,
 report_data jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 unique(workspace_id,project_id,report_version)
);
create index project_reports_workspace_project_idx on public.project_reports(workspace_id,project_id,created_at desc);
alter table public.project_reports enable row level security;
create policy "workspace members can read project reports" on public.project_reports
 for select to authenticated using(public.is_workspace_member(workspace_id));
create policy "workspace editors can create project reports" on public.project_reports
 for insert to authenticated with check(created_by=(select auth.uid()) and public.has_workspace_role(workspace_id,array['owner','admin','member']::public.workspace_role[]));
create policy "workspace admins can delete project reports" on public.project_reports
 for delete to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin']::public.workspace_role[]));
