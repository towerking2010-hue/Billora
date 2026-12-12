# Billora Privacy Policy — Draft for legal review

**Effective date:** [Insert date]  
**Operator:** [Insert legal entity name and registered address]  
**Privacy contact:** [Insert monitored privacy/support email]  
**Public service URL:** [Insert production URL]

This draft describes the intended Billora data flows. The operator must replace every bracketed placeholder, verify that the deployed service matches this document, and obtain legal review before public launch.

## 1. Information processed
Depending on the features a user enables, Billora may process:
- Account information such as name, email address, authentication identifiers and preferences.
- Workspace information, membership, roles, projects, budgets and team invitations.
- Financial records manually entered by users, including transaction dates, descriptions, amounts, currencies, categories and project associations.
- Files uploaded by users, including receipts, invoices, bills, bank statements, spreadsheets and generated reports.
- Gmail information after a user explicitly connects an account, including matching message IDs, sender, subject, date, short snippets, bounded plain-text body content and supported attachments.
- AI extraction results such as proposed dates, vendors, amounts, currencies, categories, confidence values and evidence quotes.
- Usage and security records needed to operate the service, such as assistant request timestamps and operational security records.

Billora does not ask for a user's bank password and does not currently connect directly to bank accounts.

## 2. Permissions and connected services
Gmail connection uses Google's read-only Gmail scope. Billora does not send, delete, label or modify Gmail messages. Users can disconnect Gmail in Billora and revoke access in their Google Account. Disconnecting prevents future imports; documents already copied into the Billora vault remain until deleted under the applicable retention process.

When a user chooses AI extraction or the financial assistant, the selected document content or relevant workspace financial records and question are sent to the configured Google Gemini API to produce the requested result. AI output is a proposal, not verified accounting data.

## 3. Service providers
The deployed service is expected to use:
- Supabase for authentication, database and private file storage.
- Vercel for application hosting and server execution.
- Google for Gmail API access and, when enabled, Gemini AI processing.
- [List any additional analytics, email delivery, support or infrastructure providers before launch.]

These providers process information according to their own terms and privacy documentation. The operator must confirm data-region and international-transfer arrangements before launch.

## 4. How information is used
Information is used to provide account access, store and retrieve documents, import user-authorized email evidence, organize financial records, calculate reports, support projects, prevent duplicate imports, respond to user questions and protect the service.

Billora should not use financial records for advertising. The operator must document any additional uses before enabling them.

## 5. Storage and security
Files are stored in a private bucket and are accessed through short-lived signed URLs. Workspace access is enforced using database row-level security and server-side authorization. Gmail refresh tokens are encrypted server-side using AES-256-GCM. Service-role credentials and provider secrets must remain server-only.

No internet service can guarantee absolute security. The operator must maintain access reviews, backups, incident response, dependency updates and independent security testing.

## 6. Retention and deletion
Financial documents and records are retained in the workspace until a user or authorized workspace administrator deletes them, subject to applicable legal retention duties and backup lifecycles. Disconnecting Gmail does not delete already imported material. Security and usage logs may be retained for a limited operational period.

**Before launch, the operator must implement and document complete user/workspace export, deletion, backup expiry and support request workflows.** Until then, do not promise immediate or complete erasure.

## 7. User choices and rights
Users can disconnect Gmail, manage workspace membership, review imported records and request help at [privacy contact]. Depending on the user's location, applicable law may provide rights to access, correct, export, restrict or delete personal information. The operator must provide a working process to handle those requests.

## 8. Financial accuracy
AI-extracted values remain unverified until reviewed. Reports distinguish verified from pending records and do not perform currency conversion unless a future feature explicitly provides it. Billora reports are management tools, not audited financial statements, tax advice or a substitute for professional accounting services.

## 9. Children
Billora is intended for business and personal financial organization and is not designed for children.

## 10. International processing and changes
Information may be processed in the regions used by the service providers. The operator will publish material policy changes at this URL and update the effective date.

## 11. Contact
[Insert legal entity name, postal address and monitored privacy contact email.]
