-- Dubai workspace defaults: AED is the reporting currency.
-- Preserve workspaces with existing financial data; never relabel historical balances.
alter table public.workspaces alter column base_currency set default 'AED';
alter table public.profiles alter column preferred_currency set default 'AED';

update public.workspaces w
set base_currency='AED', updated_at=now()
where w.base_currency='USD'
  and not exists (select 1 from public.financial_transactions t where t.workspace_id=w.id)
  and not exists (select 1 from public.projects p where p.workspace_id=w.id)
  and not exists (select 1 from public.documents d where d.workspace_id=w.id);

update public.profiles p
set preferred_currency='AED', updated_at=now()
where p.preferred_currency='USD'
  and exists (select 1 from public.workspaces w where w.created_by=p.id and w.base_currency='AED');
