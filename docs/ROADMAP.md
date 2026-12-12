# Billora — Delivery Roadmap

## Phase 0 — Foundation
- [x] Initialize Next.js and TypeScript project
- [x] Add initial responsive dashboard shell
- [x] Establish visual design tokens
- [x] Document product scope and architecture
- [ ] Add CI build/typecheck workflow
- [ ] Run a clean install and production build

## Phase 1 — Real application foundation
- [ ] Configure Supabase project and environment validation
- [ ] Authentication, onboarding and workspace creation
- [ ] PostgreSQL schema and tenant isolation/RLS
- [ ] User profile, settings and secure session handling
- [ ] Error handling, empty states and accessibility

## Phase 2 — Document vault
- [ ] Private object storage and upload policies
- [ ] Desktop drag/drop and mobile camera/file upload
- [ ] Document metadata, tags and search
- [ ] Secure preview and authorized downloads
- [ ] Versioning, checksums, duplicate suggestions
- [ ] Document review and audit history

## Phase 3 — Financial extraction
- [ ] OCR/PDF parsing pipeline
- [ ] Structured extraction schemas
- [ ] Confidence and source evidence
- [ ] Review queue and correction workflow
- [ ] Currency/date validation and duplicate candidates

## Phase 4 — Gmail
- [ ] Google Cloud OAuth setup guide
- [ ] OAuth callback, state validation and encrypted token storage
- [ ] Gmail connection management and disconnect
- [ ] Message search/import with minimum scopes
- [ ] Attachment retrieval and incremental sync
- [ ] Retry, quotas, sync logs and user controls
- [ ] Google OAuth verification requirements completed before public Gmail launch

## Phase 5 — Finance and projects
- [ ] Transaction ledger and categories
- [ ] Account and bank statement imports
- [ ] Reconciliation and transfer handling
- [ ] Budgets, recurring transactions and multi-currency
- [ ] Projects, budgets, collaborators and allocations
- [ ] Receivables/payables and project profitability

## Phase 6 — Reports and assistant
- [ ] Monthly and annual close workflow
- [ ] Project close reports
- [ ] Drill-down from report line to transaction and document
- [ ] PDF, XLSX and CSV exports
- [ ] AI assistant grounded in authorized, verified records
- [ ] Scheduled reports and exception notifications

## Phase 7 — Release
- [ ] Subscription/usage controls
- [ ] Privacy policy, terms and data retention controls
- [ ] Security testing and independent review
- [ ] Backup and restore validation
- [ ] Load, mobile, accessibility and cross-browser testing
- [ ] Production deployment and monitoring

## Release gates
No phase is considered complete merely because its UI exists. Each feature needs working persistence, authorization, error handling, tests and documented setup. Never describe Gmail, bank connectivity, document permanence or report accuracy as production-ready until the corresponding integration and security checks pass.
