# Billora

**Every transaction. Every document. One place.**

Billora is a multi-user financial workspace for individuals and businesses. It brings together uploaded evidence, read-only Gmail imports, a reviewable transaction ledger, project budgets and traceable monthly reports.

## Implemented application features

- Email/password sign-up, sign-in, email confirmation callback and password-reset request.
- Personal workspace creation at registration; additional personal/business workspaces, workspace switching and owner/admin invitations with member/viewer roles.
- Workspace-scoped database policies and private document storage.
- Server-validated document upload (PDF, JPEG, PNG, WebP, CSV, XLS/XLSX), 25 MB per-file limit, SHA-256 duplicate detection and secure signed access.
- Document search and metadata; optional Gemini extraction for supported PDFs, images and CSV, with confidence/evidence and human review.
- Transaction ledger with create, edit, delete, review status, categories, project association and source-document linkage.
- Projects with budgets, dates, statuses and verified currency-matched income/cost summaries.
- Monthly reporting with currency-aware totals, pending-record disclosure, CSV export, saved snapshots, archived PDF generation and report history.
- Workspace-grounded AI financial assistant using imported workspace records.
- Project close reports with verified income/costs, budgets, transaction detail and archived PDF.
- Gmail read-only OAuth, encrypted refresh-token storage, message metadata/body import, supported attachment import, SHA-256 deduplication and cursor-based incremental sync.
- Resumable historical Gmail finance search with persisted pagination; when no date range is supplied, the historical search has no fixed 18-month cutoff.

## Technology

- Next.js App Router + TypeScript + Tailwind CSS
- Supabase Auth, PostgreSQL, row-level security and private Storage
- Google Gmail API (gmail.readonly) for financial email discovery and attachment import
- Gemini Developer API for optional server-side document extraction and workspace assistance
- GitHub Actions typecheck and production build

## Local development

    npm install
    cp .env.example .env.local
    # Configure Supabase values. Optional integrations need their own credentials.
    npm run dev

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

## Production status

The GitHub repository is connected to the Vercel production project, and the latest production deployment inspected on 2026-12-12 was marked **Ready**. The Supabase database has the pre-existing baseline plus 22 recorded follow-up migrations, including the workspace-grant repair, AED defaults and historical Gmail cursor support.

A successful deployment is not the same as a completed production acceptance test. Sign-in/session refresh, a real Gmail OAuth connection and historical scan, Gemini extraction, SMTP delivery, tenant isolation, document access and report accuracy still need end-to-end validation with the owner's accounts and test data.

## Important limitations before real financial use

- Gmail sync imports email evidence and attachments into the private vault. It does not automatically turn every email into a verified ledger transaction. Extracted candidates must be reviewed and verified by a person.
- Historical Gmail search is resumable and user-triggered in batches of up to 25 messages. There is no durable background queue or guaranteed scheduled sync.
- Bank-statement extraction does not yet reconcile opening/closing balances or automatically match statement lines against ledger entries.
- Currency conversion is not implemented. Keep each currency separate; never treat mixed-currency amounts as one total.
- XLSX content parsing/export, broad fuzzy duplicate matching, annual close, scheduled reports/notifications and persistent assistant conversations remain unfinished.
- The assistant uses the configured Gemini model and a bounded selection of imported workspace records. It is not a live Gmail search, audited accounting system, tax adviser or bank-certified balance source.
- SMTP, Google OAuth verification and any applicable restricted-scope assessment, owner-approved privacy/terms/retention details, backup/restore validation, leaked-password protection and independent security review remain release requirements.

Do not upload real customer or bank records until authentication/session behaviour, workspace isolation, Gmail OAuth and historical pagination, extraction review, signed document access, report accuracy, backups and privacy/retention have been tested end to end.
