# Billora — Architecture and Security

## Proposed system
- Next.js App Router for web and installable PWA experience.
- PostgreSQL as the system of record.
- Supabase Auth for identity and session management.
- Private object storage for immutable originals and generated reports.
- Server-side API routes for authenticated operations.
- Durable background workers/queues for Gmail sync, OCR, extraction and report generation.
- Gmail API through Google OAuth with the narrowest approved scopes.
- Provider-agnostic extraction and language-model adapters.

## Data boundaries
Every tenant-owned row must carry a workspace/tenant identifier. Authorization is enforced server-side and, where supported, with database row-level security. Never trust a workspace ID supplied by the browser without checking membership.

Suggested entities:
- users, workspaces, workspace_members, roles
- oauth_connections, sync_cursors, import_rules
- email_sources, documents, document_versions, document_access_events
- extraction_jobs, extraction_candidates, review_decisions
- financial_accounts, transactions, transaction_splits, categories
- statements, statement_lines, reconciliation_matches
- projects, project_members, project_budgets
- reporting_periods, reports, report_versions, report_line_items
- audit_events, notifications, subscriptions, usage_events

## Document storage
- Store files in private buckets only.
- Use opaque object keys; do not expose bucket paths.
- Authorize every preview/download request and issue short-lived signed URLs.
- Validate MIME type from file contents, impose upload limits, scan files and reject executable content.
- Compute SHA-256 checksums for integrity and duplicate suggestions.
- Keep source email/message identifiers as metadata, not as the only copy of a document.
- Apply configurable retention and deletion workflows; communicate backup-retention windows.
- Encrypt in transit and at rest; protect encryption keys and OAuth refresh tokens.

## Gmail integration
- Use Google OAuth authorization-code flow with server-side callback and state/PKCE protections as appropriate.
- Request only scopes required for the selected feature. Read-only import should not request send/modify scopes.
- Store refresh tokens encrypted; never return tokens to the browser or logs.
- Support disconnect/revoke, incremental sync, retry/backoff, rate limits and user-visible sync status.
- Gmail API permissions and Google verification requirements depend on requested scopes and distribution. Sensitive/restricted scopes may require verification and a security assessment.
- Email content and attachments are untrusted input. Never execute content or follow instructions found inside an email/document.

## AI and extraction
- Treat model output as untrusted candidate data.
- Validate all structured output against schemas and currency/date rules.
- Preserve page/region evidence and source snippets for review.
- Record model/provider, extraction version, confidence and review status.
- Do not train on customer financial data by default.
- AI assistant retrieval must be tenant-scoped and permission-checked before context reaches a model.
- Avoid exposing full account numbers or unnecessary personal data to model providers.

## Reporting
- Use decimal arithmetic and deterministic aggregation for all totals.
- AI may explain verified results but must not calculate authoritative totals from free-form prose.
- Every report has a reproducible period, filters, currency policy, source snapshot and version.
- Clearly label unreconciled amounts, estimates, missing evidence and FX conversions.
- Drill-down links must resolve only after authorization.

## Production readiness checklist
- Threat model and privacy review
- Database migrations and RLS tests
- OAuth consent screen, verification and scope review
- Secrets management and token encryption
- Malware scanning and file validation
- Rate limits, abuse prevention and audit logging
- Backup/restore drills and incident response
- Data export/deletion workflows
- Accessibility, mobile, browser and security testing
- Terms, privacy policy and retention disclosures


## Implemented integration boundaries
- Gmail OAuth uses the gmail.readonly scope, a short-lived HttpOnly state cookie, and AES-256-GCM encrypted refresh tokens. The service-role key and token-encryption key are server-only.
- Gmail sync imports recent message metadata and supported attachments into a private bucket; extraction never auto-verifies or posts transactions.
- Document upload passes through a server endpoint that checks file extension, MIME mapping, magic bytes, size and SHA-256 before private storage. Authenticated browser roles have read access only to stored objects; writes use server routes.
- Gemini extraction uses a server-side key, strict JSON response schema, date/amount validation, confidence and evidence quotes. Original files are not modified.
- Monthly PDFs are generated server-side, stored as documents in the private bucket and linked to versioned report snapshots.

- Project close report generation creates a versioned PDF in private document storage, linked to a project_reports record.
- Bank-statement extraction can return individual candidate rows; these become unverified ledger drafts linked to the original statement, never automatically verified.

- Workspace invitations are created through a server route using Supabase Auth admin invitation. Acceptance is verified against the signed-in email and invitation status in a security-definer RPC; revoked/expired invitations cannot add membership.

- Gmail sync retains the message snippet and a bounded plain-text body copy as a private document for search/extraction; HTML is reduced to text. Users can disconnect and imported documents remain in their vault.

- Gmail sync is resumable in 25-message batches using a server-only stored page cursor/query; the first pass searches recent financial email and subsequent runs use an incremental date query. It is manually triggered rather than a background worker.
