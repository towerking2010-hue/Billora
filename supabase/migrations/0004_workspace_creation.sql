-- Allow a signed-in user to create additional personal or business workspaces atomically.
create or replace function public.create_workspace(workspace_name text, workspace_type public.workspace_kind, workspace_currency text default 'USD')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  created_workspace uuid;
begin
  if actor is null then
    raise exception 'Authentication required';
  end if;
  if length(trim(workspace_name)) < 1 or length(trim(workspace_name)) > 120 then
    raise exception 'Workspace name must be between 1 and 120 characters';
  end if;
  if workspace_currency !~ '^[A-Za-z]{3}$' then
    raise exception 'Currency must be a three-letter code';
  end if;

  insert into public.workspaces(name,kind,created_by,base_currency)
  values(trim(workspace_name),workspace_type,actor,upper(workspace_currency))
  returning id into created_workspace;

  insert into public.workspace_members(workspace_id,user_id,role)
  values(created_workspace,actor,'owner');

  return created_workspace;
end;
$$;

revoke all on function public.create_workspace(text,public.workspace_kind,text) from public, anon;
grant execute on function public.create_workspace(text,public.workspace_kind,text) to authenticated;
