-- Restore least-privilege Data API grants for the app's RLS-protected tables.
-- RLS remains enabled and continues to decide which rows each user can access.
grant usage on schema public to authenticated, service_role;

grant select on table
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.projects,
  public.documents,
  public.financial_transactions,
  public.audit_events,
  public.monthly_reports,
  public.gmail_connections,
  public.email_imports,
  public.project_reports,
  public.workspace_invitations
to authenticated;

grant update on table
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.projects,
  public.documents,
  public.financial_transactions
to authenticated;

grant insert on table
  public.workspace_members,
  public.projects,
  public.documents,
  public.financial_transactions
to authenticated;

grant delete on table
  public.workspace_members,
  public.projects,
  public.documents,
  public.financial_transactions
to authenticated;

-- Server-side routes use the service role and remain protected from browser exposure.
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- Keep future postgres-owned tables usable by trusted server routes.
alter default privileges for role postgres in schema public
  grant all privileges on tables to service_role;
alter default privileges for role postgres in schema public
  grant all privileges on sequences to service_role;
