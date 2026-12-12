-- Reports, email-import records and audit events are written by trusted server code only.
drop policy if exists "workspace editors can create saved reports" on public.monthly_reports;
drop policy if exists "workspace admins can delete saved reports" on public.monthly_reports;
revoke insert,update,delete on public.monthly_reports from anon,authenticated;
grant select on public.monthly_reports to authenticated;

drop policy if exists "workspace editors can create project reports" on public.project_reports;
drop policy if exists "workspace admins can delete project reports" on public.project_reports;
revoke insert,update,delete on public.project_reports from anon,authenticated;
grant select on public.project_reports to authenticated;

drop policy if exists "workspace editors can create imported email records" on public.email_imports;
drop policy if exists "workspace editors can update imported email records" on public.email_imports;
revoke insert,update,delete on public.email_imports from anon,authenticated;
grant select on public.email_imports to authenticated;

drop policy if exists "workspace members can create audit events" on public.audit_events;
revoke insert,update,delete on public.audit_events from anon,authenticated;
grant select on public.audit_events to authenticated;
