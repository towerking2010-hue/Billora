create table public.assistant_usage (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 created_at timestamptz not null default now()
);
create index assistant_usage_user_time_idx on public.assistant_usage(user_id,created_at desc);
alter table public.assistant_usage enable row level security;
revoke all on public.assistant_usage from anon,authenticated;
