alter table public.projects alter column currency set default 'AED';
alter table public.financial_transactions alter column currency set default 'AED';
update public.projects p set currency='AED',updated_at=now()
where p.currency='USD'
 and not exists(select 1 from public.financial_transactions t where t.project_id=p.id)
 and not exists(select 1 from public.documents d where d.project_id=p.id);
