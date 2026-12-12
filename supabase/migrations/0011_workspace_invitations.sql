create table public.workspace_invitations (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 email text not null,
 role public.workspace_role not null check(role in ('member','viewer')),
 invited_by uuid not null references auth.users(id),
 status text not null default 'pending' check(status in ('pending','accepted','revoked','expired')),
 expires_at timestamptz not null default now()+interval '7 days',
 created_at timestamptz not null default now(),
 accepted_at timestamptz
);
create unique index workspace_invitations_pending_email_unique
 on public.workspace_invitations(workspace_id,lower(email)) where status='pending';
create index workspace_invitations_workspace_created_idx
 on public.workspace_invitations(workspace_id,created_at desc);
alter table public.workspace_invitations enable row level security;
revoke all on public.workspace_invitations from anon,authenticated;
grant select on public.workspace_invitations to authenticated;
create policy "workspace owners and admins can view invitations" on public.workspace_invitations
 for select to authenticated using(public.has_workspace_role(workspace_id,array['owner','admin']::public.workspace_role[]));

create or replace function public.accept_workspace_invitation(invitation_id uuid)
returns uuid
language plpgsql
security definer
set search_path=''
as $$
declare
 actor uuid := auth.uid();
 actor_email text;
 invite public.workspace_invitations%rowtype;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 select lower(email) into actor_email from auth.users where id=actor;
 select * into invite from public.workspace_invitations where id=invitation_id and lower(email)=actor_email for update;
 if not found then raise exception 'Invitation not found for this account'; end if;
 if invite.status='accepted' then
   return invite.workspace_id;
 end if;
 if invite.status<>'pending' or invite.expires_at<now() then
   update public.workspace_invitations set status='expired' where id=invite.id and status='pending';
   raise exception 'Invitation is expired or no longer active';
 end if;
 insert into public.workspace_members(workspace_id,user_id,role)
 values(invite.workspace_id,actor,invite.role)
 on conflict(workspace_id,user_id) do nothing;
 update public.workspace_invitations set status='accepted',accepted_at=now() where id=invite.id;
 return invite.workspace_id;
end;
$$;
revoke all on function public.accept_workspace_invitation(uuid) from public,anon;
grant execute on function public.accept_workspace_invitation(uuid) to authenticated;
