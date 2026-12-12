-- Atomically enforce per-user assistant usage limits under concurrent requests.
create or replace function public.consume_assistant_request(
  target_user uuid,
  target_workspace uuid,
  request_limit integer default 25
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  used_count integer;
begin
  if request_limit < 1 or request_limit > 100 then
    raise exception 'Invalid assistant request limit';
  end if;

  if not exists (
    select 1 from public.workspace_members wm
    where wm.user_id = target_user and wm.workspace_id = target_workspace
  ) then
    raise exception 'User is not a member of this workspace';
  end if;

  perform pg_advisory_xact_lock(hashtext(target_user::text)::bigint);
  delete from public.assistant_usage
    where user_id = target_user and created_at < now() - interval '7 days';

  select count(*)::integer into used_count
    from public.assistant_usage
    where user_id = target_user and created_at >= now() - interval '1 hour';

  if used_count >= request_limit then
    return false;
  end if;

  insert into public.assistant_usage(user_id, workspace_id)
  values(target_user, target_workspace);

  return true;
end;
$$;

revoke all on function public.consume_assistant_request(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.consume_assistant_request(uuid, uuid, integer) to service_role;
