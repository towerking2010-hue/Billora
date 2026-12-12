create policy "workspace members can read teammate profiles" on public.profiles
 for select to authenticated using (
  exists (
   select 1 from public.workspace_members wm
   where wm.user_id=public.profiles.id
     and public.is_workspace_member(wm.workspace_id)
  )
 );
