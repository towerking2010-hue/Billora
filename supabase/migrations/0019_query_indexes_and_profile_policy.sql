-- Billora query-path indexes and profile policy consolidation.
-- These indexes cover foreign-key joins used by workspace and document views.
create index if not exists assistant_usage_workspace_idx on public.assistant_usage(workspace_id);
create index if not exists audit_events_actor_idx on public.audit_events(actor_id);
create index if not exists documents_project_idx on public.documents(project_id);
create index if not exists documents_uploaded_by_idx on public.documents(uploaded_by);
create index if not exists email_imports_connection_idx on public.email_imports(connection_id);
create index if not exists financial_transactions_created_by_idx on public.financial_transactions(created_by);
create index if not exists financial_transactions_document_idx on public.financial_transactions(document_id);
create index if not exists financial_transactions_project_idx on public.financial_transactions(project_id);
create index if not exists gmail_connections_connected_by_idx on public.gmail_connections(connected_by);
create index if not exists monthly_reports_created_by_idx on public.monthly_reports(created_by);
create index if not exists project_reports_created_by_idx on public.project_reports(created_by);
create index if not exists project_reports_pdf_document_idx on public.project_reports(pdf_document_id);
create index if not exists project_reports_project_idx on public.project_reports(project_id);
create index if not exists projects_created_by_idx on public.projects(created_by);
create index if not exists workspace_invitations_invited_by_idx on public.workspace_invitations(invited_by);
create index if not exists workspaces_created_by_idx on public.workspaces(created_by);

-- Preserve exactly the same profile visibility while avoiding two permissive SELECT policies.
drop policy if exists "profiles are readable by their owner" on public.profiles;
drop policy if exists "workspace members can read teammate profiles" on public.profiles;
create policy "users can read own and workspace teammate profiles" on public.profiles
 for select to authenticated
 using (
  id = (select auth.uid())
  or exists (
   select 1
   from public.workspace_members wm
   where wm.user_id = profiles.id
     and public.is_workspace_member(wm.workspace_id)
  )
 );
