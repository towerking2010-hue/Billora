-- Harden direct execution of trigger-only and membership helper functions.
-- Membership helpers remain callable by authenticated users because RLS policies use them.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.has_workspace_role(uuid, public.workspace_role[]) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.has_workspace_role(uuid, public.workspace_role[]) to authenticated;
