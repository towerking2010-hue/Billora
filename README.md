# Billora

**Every transaction. Every document. One place.**

Billora is a multi-user financial workspace for individuals and businesses. It brings together uploaded evidence, read-only Gmail imports including searchable email-body evidence, a reviewable transaction ledger, project budgets and traceable monthly reports.

## Implemented application features
- Email/password sign-up, sign-in, email confirmation callback and password reset.
- Personal workspace creation at registration; additional personal/business workspace creation, workspace switching and owner/admin invitations with member/viewer roles.
- Workspace-scoped database policies and private document storage.
- Server-validated document upload (PDF, JPEG, PNG, WebP, CSV, XLS/XLSX), 25 MB limit, SHA-256 duplicate detection and secure signed access.
- Document search and metadata; optional Gemini extraction for PDFs, images and CSV, with confidence/evidence and human review.
- Transaction ledger with create, edit, delete, review status, categories, project association and source-document linkage.
- Projects with budgets, dates, statuses and verified currency-matched income/cost summaries.
- Monthly reporting with currency-aware totals, pending-record disclosure, CSV export, saved snapshots, archived PDF generation and report history.
- Workspace-grounded AI financial assistant using verified/pending ledger records, project summaries and extracted document metadata.
- Project close reports with verified income/costs, budgets, transaction detail and archived PDF.
- Gmail read-only OAuth scaffolding, encrypted refresh-token storage and attachment import into the private vault.

## Technology
- Next.js App Router + TypeScript + Tailwind CSS
- Supabase Auth, PostgreSQL, row-level security and private Storage
- Google Gmail API (gmail.readonly) for financial email discovery and attachment import
- Gemini Developer API for optional server-side document extraction
- GitHub Actions typecheck and production build

## Local development
```bash
npm install
cp .env.example .env.local
# Configure Supabase values. Optional integrations need their own credentials.
npm run dev
```

Setup guides:
- [Owner setup actions required](docs/OWNER_SETUP_REQUIRED.md)
- [Deployment checklist](docs/DEPLOYMENT_CHECKLIST.md)
- [Supabase setup](docs/SUPABASE_SETUP.md)
- [Gmail OAuth setup](docs/GMAIL_SETUP.md)
- [Product specification](docs/PRODUCT_SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Delivery roadmap](docs/ROADMAP.md)
- [Privacy policy draft](docs/PRIVACY_POLICY_DRAFT.md)
- [Terms draft](docs/TERMS_DRAFT.md)

## Important production limitations
Billora is still an actively developed application, not yet a production-ready financial service. You must configure a real Supabase project and apply migrations in order (0001 through 0016), configure Google OAuth and complete applicable Google verification before public Gmail use, and provide a Gemini API key if AI extraction is wanted. Live tenant-isolation, OAuth, storage, backup/restore and security tests have not yet been run against your own cloud project.

Gmail sync currently imports message metadata and supported attachments; it does not yet automatically create verified ledger entries. Bank-statement extraction can propose individual transaction rows, which are added as unverified drafts for review. AI extraction creates draft candidate fields and never verifies them automatically. Direct bank connectivity, full statement reconciliation, multi-currency conversion, project-level permissions, automated background retries, scheduled reports, subscriptions, production monitoring, data export/deletion workflows and independent security review remain outstanding. Basic workspace invitations and member/viewer roles are implemented.

Do not upload real financial records until you have configured the production project, reviewed access policies, enabled backups and completed the required security checks.
