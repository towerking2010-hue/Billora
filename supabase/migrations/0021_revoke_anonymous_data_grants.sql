-- Anonymous browser sessions do not need direct privileges on Billora's data tables.
-- Authenticated access remains governed by the existing workspace RLS policies.
revoke all privileges on all tables in schema public from anon;
revoke all privileges on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon;

-- Keep future PostgreSQL-owned public tables closed to the anonymous role by default.
alter default privileges for role postgres in schema public
  revoke all on tables from anon;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon;
