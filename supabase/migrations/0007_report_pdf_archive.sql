alter table public.monthly_reports
 add column if not exists pdf_document_id uuid references public.documents(id) on delete set null;
create index if not exists monthly_reports_pdf_document_idx on public.monthly_reports(pdf_document_id);
