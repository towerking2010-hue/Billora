# Billora

**Every transaction. Every document. One place.**

Billora is a multi-user financial intelligence platform for individuals and businesses. It brings together financial email discovery, durable document storage, transaction organization, project accounting and explainable monthly reporting.

## Product principles
- Financial records are traceable to original source documents.
- AI extraction is assistive: uncertain values require human review.
- Each user's data is isolated and private by default.
- Original documents are preserved independently of Gmail and device galleries.
- Reports distinguish verified facts, estimates and AI-generated observations.

## Technology
- Next.js App Router + TypeScript + Tailwind CSS
- Supabase Auth, PostgreSQL and private Storage
- Gmail API integration planned with least-privilege OAuth scopes
- Background processing planned for imports, OCR and report generation

## Local development
```bash
npm install
cp .env.example .env.local
# Add your Supabase project URL and publishable/anon key to .env.local
npm run dev
```

See [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) to configure Supabase and apply the initial migration.

## Current implementation status
- Responsive dashboard preview (all financial figures are sample data)
- Email/password authentication UI, password reset flow and Supabase SSR session refresh
- Automatic personal workspace creation on new account registration
- Initial multi-tenant schema with workspace-scoped row-level security
- Private document bucket and role-aware storage policies
- Project, document, transaction and audit metadata foundations

## Not yet production-ready
The Supabase project must still be configured and the migration/security policies tested in a live environment. Document upload and retrieval UI, Gmail connection, bank imports, OCR/AI extraction, accounting workflows, and report generation are not implemented yet. Do not upload real financial documents or connect real financial accounts to an unverified deployment.

Read [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/ROADMAP.md](docs/ROADMAP.md), and [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).
