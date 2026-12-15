# Billora Clean Rebuild — v1

## Decision

Rebuild the application on a dedicated branch instead of continuing to patch the current document-extraction flow. Keep the existing production branch and database intact until the replacement passes acceptance tests.

- Repository: `towerking2010-hue/Billora`
- Rebuild branch: `rebuild/billora-clean-v1`
- Existing database: retain in place; no destructive reset or table truncation.
- Existing source files: retain as reference until replacement modules are ready.
- Existing private storage objects: preserve originals and storage paths.

## Non-negotiable financial rules

1. Source documents are immutable evidence. Never overwrite the original upload.
2. Extraction creates candidate data only. It must never mark a document or transaction verified.
3. Only user-verified transactions are included in report totals.
4. Use exact decimal strings / PostgreSQL numeric values for money; never JavaScript floating-point arithmetic for accounting totals.
5. Use the transaction's posted date, not the statement issue date or upload date, for monthly grouping.
6. Exclude balances, statement summaries, duplicate summary rows and internal transfers from income/expense totals.
7. Duplicate matches are flagged for review; never silently discard a source row.
8. Every generated report records its period, currency, filters, included verified transaction IDs and generation version.

## Rebuilt architecture

### 1. Upload and vault

- Browser uploads files directly to a private Supabase Storage bucket using short-lived, authenticated signed-upload authorization. Do not proxy 25 MB file bodies through a Vercel Function.
- Accept multiple PDF and TXT files, with a strict 25 MB per-file limit and per-file progress/results.
- Validate extension, declared MIME, file signature, non-zero size and SHA-256.
- Store one document row per successfully stored object. Keep failed uploads visible with actionable per-file errors.
- Preserve existing object keys and records; do not force users to upload the same files again.

### 2. Document reading pipeline

- Process files one at a time with an explicit job state: queued, reading, needs_review, completed, or failed.
- For text-based PDFs, extract selectable text locally on the server using a maintained PDF text parser. Send extracted text—not raw PDF bytes—to the structured extraction layer.
- For scanned/image-only PDFs, detect that text extraction returned too little usable content and route to a separately tested OCR path. Never report a blank PDF as successfully read.
- TXT files are decoded with size limits and safe text normalization.
- Keep provider integration behind a small adapter. Provider/model errors must be shown verbatim enough to diagnose, with request IDs and safe server logs; never silently switch to a retired model.
- Validate all model output against a strict schema and independently validate dates, amounts, currencies, transaction types and evidence before saving.
- A document with no usable transaction evidence remains a reviewable document; it does not create invented ledger entries.

### 3. Review and ledger

- Show source document, extracted values, evidence snippets, warnings and duplicate candidates side by side.
- Users can edit, accept or reject each candidate.
- Insert accepted candidates as `needs_review` ledger rows. A separate explicit user action verifies them.
- Enforce idempotency using document ID plus stable source-row fingerprint. Re-running extraction must not create duplicate transactions.
- Preserve statement rows with their source page/line evidence and account label when available.

### 4. Monthly reporting

- Derive months from verified transaction dates.
- Generate one report per month and currency (do not combine currencies without an explicit conversion policy).
- Calculate totals in SQL/Postgres numeric arithmetic from verified rows only.
- Include opening/closing balances only when they are explicitly supported by statement evidence and clearly labeled.
- Generate a readable PDF with summary, category totals, transaction detail, excluded/pending counts and methodology.
- Store each PDF privately and archive the report snapshot for reproducibility.
- If there are no verified rows for a month, explain that no reportable verified activity exists instead of generating misleading zero totals.

### 5. Application experience

Rebuild the interface around five primary destinations:
- Overview
- Documents
- Transactions
- Reports
- Settings

The overview is a concise financial workspace, not a crowded admin console. The document vault is the central capture/review workflow. Support desktop and mobile layouts, keyboard navigation, accessible contrast and clear empty/error/loading states.

## Delivery sequence

1. **Foundation:** audit existing auth, workspace/RLS, storage policies, database tables, secrets and deployment settings. Snapshot schema and counts. No destructive changes.
2. **Document pipeline:** signed direct uploads, PDF text extraction, TXT parsing, queue/status model, provider adapter and extraction tests.
3. **Review + ledger:** candidate review UI, idempotent draft insertion, edit/verify/reject actions and duplicate warnings.
4. **Reporting:** deterministic monthly aggregation and archived PDF output.
5. **Application rebuild:** polished overview, documents, transactions, reports and settings.
6. **Acceptance:** automated unit/integration tests, production build, RLS/storage tests, representative PDFs/TXT fixtures, retry tests, duplicate tests and a full end-to-end monthly report test.

## Acceptance gates

Do not call the rebuild complete until all of these pass:

- Upload several PDFs and TXT files in one batch, including a file close to the 25 MB limit.
- Retry a failed file without re-uploading the rest of the batch.
- Read a text-based PDF without sending its binary payload to the language model.
- Detect an image-only PDF and route it through OCR or clearly explain the unsupported case.
- Extract dates and amounts from representative bank statements and invoices.
- Reprocessing the same source does not duplicate ledger rows.
- No extraction path can mark a transaction verified.
- Monthly totals match independently calculated fixtures and exclude unverified/rejected entries.
- PDF reports download and reopen correctly.
- Existing seven uploaded documents and all existing user/workspace records remain intact.
- Production build and deployment are healthy.

## Explicitly out of scope for this first rebuild

- Gmail/email scanning or mailbox access.
- Paid AI plans, paid OCR, paid queues or other paid infrastructure.
- Automatic bank connections or payments.
- Tax filing, accounting certification or audited financial statements.

The first release is upload-first and free-tier-first. Optional integrations can be reconsidered only after the core workflow is reliable.
