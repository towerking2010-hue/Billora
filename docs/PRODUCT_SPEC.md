# Billora — Product Specification

## Vision
Billora is a secure financial records and intelligence workspace for individuals, freelancers, teams and businesses. It unifies financial email discovery, uploaded evidence, transaction records, project accounting and understandable reporting.

## Product pillars
1. **Capture** — connect Gmail with explicit OAuth consent; upload files from desktop, mobile or camera; later support additional providers.
2. **Understand** — extract candidate vendor, dates, amounts, currencies, tax, invoice numbers and line items from supported documents.
3. **Verify** — present confidence and source evidence; users review ambiguous or conflicting values before they become trusted records.
4. **Organize** — searchable permanent document vault, transaction ledger, personal/business workspaces and project associations.
5. **Explain** — monthly, annual and project reports with drill-down to underlying transactions and original evidence.
6. **Control** — export, retention, sharing, audit history and account deletion controls.

## Primary user journeys
### Gmail import
1. User reviews the requested Google permissions and connects an account.
2. Billora discovers candidate financial messages within the authorized scope.
3. User can preview the messages and choose import rules.
4. Background jobs fetch message metadata and permitted attachments.
5. Original files are stored in private object storage; checksums prevent duplicate storage.
6. Extraction creates draft transactions/documents with source links and confidence.
7. User reviews uncertain values and confirms records.

### Manual capture
1. User uploads a PDF, image, spreadsheet or supported document.
2. Billora validates type and size, stores the original privately and calculates a checksum.
3. Extraction proposes document type and financial fields.
4. User confirms or corrects the extracted information.
5. Document can be associated with a personal ledger or business project.

### Monthly close
1. A reporting period is prepared from confirmed records.
2. Reconciliation checks flag unmatched bank entries, duplicate candidates, missing evidence and unreviewed drafts.
3. User reviews exceptions.
4. Billora generates a versioned report with methodology, totals, category detail and links to evidence.
5. PDF and spreadsheet exports are retained and downloadable.

### Project close
1. User creates a project with budget, currency, dates and collaborators.
2. Incoming/outgoing records are assigned to the project.
3. Dashboard tracks budget, income, costs, receivables and payables.
4. Close report includes source-linked totals and unresolved exceptions.

## Core modules
- Authentication, profile and workspace management
- Gmail connections and import rules
- Document vault and secure preview/download
- Extraction review queue
- Transactions and categories
- Accounts and statement reconciliation
- Projects, budgets and project members
- Monthly, annual and project reporting
- AI financial assistant with permission-aware retrieval
- Notifications, audit log, export and retention controls
- Billing and subscription limits (later phase)

## Financial correctness rules
- Preserve source files; never silently overwrite originals.
- Store currency as ISO 4217 and amounts as exact decimal values, never floating point.
- Store transaction date, source date, import date and timezone distinctly.
- Never infer a bank balance from incomplete transaction history without labeling it.
- Transfers between a user's own accounts must not be counted as income or expense.
- Refunds, reversals, fees, taxes and foreign exchange must be modeled explicitly.
- Duplicates are candidates until resolved; never silently delete evidence.
- Reports must disclose period, currency, included accounts, exclusions and reconciliation status.
- AI-generated explanations are not accounting certification, tax advice or audited statements.

## Non-goals for initial release
- Initiating bank transfers or payments.
- Filing taxes or providing certified accounting/audit opinions.
- Unrestricted mailbox access.
- Silent sending/deleting/modifying Gmail messages.
- Treating AI extraction as authoritative without review.


## Team access
Workspace owners and admins can invite teammates by email as members (edit access) or viewers (read-only). Invitations expire after seven days and can be revoked. SMTP delivery must be configured in Supabase Auth. Project-specific permissions are not yet separate from workspace roles.
