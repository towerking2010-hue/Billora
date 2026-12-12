-- Browser users need row-level CRUD only; table-management privileges must never
-- be granted to the authenticated API role on application data tables.
revoke truncate, trigger, references on all tables in schema public from authenticated;

-- Keep future PostgreSQL-owned public tables free of elevated browser grants.
alter default privileges for role postgres in schema public
  revoke truncate, trigger, references on tables from authenticated;
