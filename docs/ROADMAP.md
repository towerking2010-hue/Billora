# Billora — Delivery Roadmap

## Phase 0 — Foundation
- [x] Initialize Next.js and TypeScript project
- [x] Add initial responsive dashboard shell
- [x] Establish visual design tokens
- [x] Document product scope and architecture
- [x] Add CI build/typecheck workflow
- [x] Run GitHub Actions clean install, typecheck and production build (latest verified run)

## Phase 1 — Real application foundation
- [x] Add Supabase client/session foundation and environment template
- [x] Configure the live Billora Supabase project and server/browser environment variables
- [x] Add email/password sign-up, sign-in and password-reset request UI
- [x] Add automatic personal workspace creation on user registration
- [ ] Verify email confirmation and full auth flow against a configured Supabase project
- [x] Business workspace creation and invitation flow (new-user invitations; existing-user invitation delivery still needs an email workflow)
- [x] Add initial PostgreSQL schema and workspace-scoped RLS policies
- [x] Apply and record live migrations 0002–0018 (0001 baseline already existed); tenant-isolation testing remains open
- [x] Add secure SSR session refresh and profile foundation
- [x] Profile editing, workspace selection and team settings UI
- [ ] Production session review
- [ ] Error handling, empty states and accessibility

## Phase 2 — Document vault
- [x] Private object storage and server-side upload validation policies
- [x] Responsive desktop/mobile layout and installable PWA manifest
- [x] Desktop/mobile file picker upload and mobile camera capture
- [x] Document metadata and filename/vendor search
- [ ] Tags and advanced filters
- [x] Private signed file access and browser open/download
- [x] SHA-256 checksums and exact duplicate rejection
- [ ] Document versioning and near-duplicate suggestions
- [x] Review status foundation and extraction metadata
- [x] Visible extraction review panel with confidence, warnings and source evidence
- [ ] Document-level audit history and review queue

## Phase 3 — Financial extraction
- [x] Gemini PDF/image/CSV document extraction endpoint
- [ ] OCR fallback and spreadsheet parsing
- [x] Structured financial extraction schema
- [x] Confidence, warnings and evidence quote fields
- [x] Draft extraction and add-to-ledger review workflow
- [x] Visible extraction review with confidence, warnings and source evidence
- [ ] Field-by-field correction before creating draft ledger records
- [x] Exact duplicate-candidate flags for matching date, amount, currency and description before verification
- [ ] Broader fuzzy duplicate matching and correction workflow

## Phase 4 — Email ingestion (paused)
- [ ] Automatic Gmail OAuth and mailbox scanning paused; do not present this as an available workflow
- [x] Manual upload of email-downloaded PDF attachments through the document vault
- [ ] Google Cloud OAuth setup guide
- [ ] OAuth callback, state cookie validation and AES-256-GCM refresh-token encryption (API routes removed while paused)
- [ ] Gmail connection status and disconnect (UI and API routes removed while paused)
- [ ] Gmail read-only search and message metadata import (API route removed while paused)
- [ ] Attachment retrieval, checksum dedupe and manual sync (API route removed while paused)
- [ ] Incremental cursor-based sync with persisted pagination cursor (API route removed while paused)
- [ ] Separate resumable historical Gmail search with optional date range and no default age cutoff (API route removed while paused)
- [ ] Import email body evidence and supported attachments into private storage with exact duplicate checks (API route removed while paused)
- [ ] Basic last-sync/error status and user controls (UI and API routes removed while paused)
- [ ] User-selectable historical Gmail date-range controls in the connection UI (paused)
- [ ] Durable retry queue, quota backoff and detailed sync logs
- [ ] Google OAuth verification requirements completed before public Gmail launch

## Phase 5 — Finance and projects
- [x] Transaction ledger CRUD, categories, review status and evidence linking
- [ ] Account and bank statement imports
- [ ] Reconciliation and transfer handling
- [ ] Budgets, recurring transactions and multi-currency
- [x] Projects, budgets, dates, status and transaction allocations
- [x] Workspace member/viewer invitations and acceptance flow
- [ ] Project-level permissions and collaboration
- [ ] Receivables/payables and project profitability

## Phase 6 — Reports and assistant
- [x] Monthly verified-record reporting and saved report snapshots
- [x] Monthly PDF and CSV reports include imported Gmail evidence metadata separately from verified ledger totals
- [ ] Annual close workflow
- [x] Project close PDF reports archived in the document vault
- [x] Report transaction detail and evidence-link indicators
- [ ] Direct drill-down navigation from archived PDF
- [x] Archived PDF and CSV export
- [ ] XLSX export
- [x] Workspace-scoped AI assistant grounded in authorized financial records (requires GEMINI_API_KEY)
- [x] Atomic per-user assistant hourly request limit
- [ ] Persisted assistant conversations and richer document retrieval
- [ ] Scheduled reports and exception notifications

## Phase 7 — Release
- [ ] Subscription/usage controls
- [ ] Privacy policy, terms and data retention controls
- [x] Enable RLS on all public application tables and remove anonymous table/function grants
- [x] Remove authenticated browser TRUNCATE, TRIGGER and REFERENCES privileges while preserving row-level CRUD grants
- [ ] Tenant-isolation penetration tests and independent security review
- [ ] Backup and restore validation
- [ ] Load, mobile, accessibility and cross-browser testing
- [ ] Production deployment and monitoring — deployment build is passing; end-to-end runtime validation remains open

## Release gates
No phase is considered complete merely because its UI exists. Each feature needs working persistence, authorization, error handling, tests and documented setup. Never describe Gmail, bank connectivity, document permanence or report accuracy as production-ready until the corresponding integration and security checks pass.
