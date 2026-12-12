# Billora deployment and release checklist

Last checked: 2026-12-12

## Connected production services

- GitHub repository: `towerking2010-hue/Billora`.
- Supabase project is connected. The production database has the baseline plus migrations through the three AED/Gmail-history migrations applied after `0020_restore_authenticated_table_grants` (22 recorded migration entries in total, including the baseline outside this list).
- Vercel production deployment is Ready on `main`, commit `ef10a0a7a2a29c6c764be4b557bf00ae237ea5b5`. GitHub Actions CI run #378 for that commit completed successfully.
- The configured production environment includes the Supabase, Gmail OAuth/token-encryption, Gemini and app URL variables. Secret values must remain in the provider; never copy them into this file, GitHub, or chat.
- Workspace default currency is AED.

## Remaining owner-controlled setup

- [ ] Complete a real sign-in/sign-out/session-refresh test after the workspace grants repair. The historical runtime error `No workspace is associated with this account` was recorded before the grants migration; no recurrence was present in the latest 24-hour runtime-error check.
- [ ] Configure and test a real SMTP sender for confirmation, password reset and invitation delivery. Supabase's default email sender is not a production mail service.
- [ ] Complete Google OAuth consent-screen verification and any required restricted-scope assessment before public Gmail onboarding. OAuth/Gmail must be tested with the actual mailbox owner.
- [ ] Enable leaked-password protection in Supabase Auth.
- [ ] Publish owner-approved privacy policy, terms, retention/deletion policy and support contact.
- [ ] Confirm a backup and restore procedure appropriate to the selected Supabase plan.
- [ ] Complete an independent security review before importing real company financial records.

## Gmail behaviour and limitations

- Incremental sync retains an 18-month fallback query when no prior sync cursor exists.
- The explicit historical scan uses a separate persisted Gmail page token and query. With no dates supplied, it searches the configured finance/bank keyword set without an 18-month date cutoff.
- Gmail sync processes up to 25 messages per request. A historical scan must be continued batch by batch until the UI reports that no more pages remain.
- Email bodies and supported attachments are imported into the private document vault. Exact SHA-256 duplicates are skipped.
- Gmail access is read-only. Imported copies remain in Billora after Gmail is disconnected; retention/deletion controls are still required.
- There is no durable background queue or guaranteed scheduled Gmail sync. Sync is currently user-triggered.

## Finance, extraction and reporting limitations

- AI extraction produces suggestions/draft records; a person must review and verify them before they count in verified report totals.
- Bank statement extraction does not yet reconcile opening/closing balances or automatically match statement lines against ledger entries.
- Currency conversion is not implemented. Keep each currency separate; do not treat mixed-currency totals as a single amount.
- XLSX parsing, broader fuzzy duplicate matching, annual close, XLSX report export, scheduled reports and exception notifications remain unfinished.
- The assistant uses the configured Gemini model (current code default: `gemini-3.5-flash-lite`) and is grounded only in the bounded set of records loaded for a request; it is not a live Gmail search or audited accounting system.

## Database security review

- The `assistant_usage` table is RLS-enabled with no client policies by design; assistant quota accounting is server-side.
- Four SECURITY DEFINER workspace functions are intentionally callable by authenticated users. Their current definitions use an empty search path and validate the caller with `auth.uid()`; do not revoke them blindly because workspace creation, membership checks and invitation acceptance depend on them.
- The server-only assistant quota function is not executable by anon/authenticated roles.
- Supabase's leaked-password protection warning remains open and should be enabled in Auth settings.
- Performance advisor currently reports unused indexes; do not remove them solely from a low-traffic project's early usage statistics.

## Release gate

Do not use real customer or bank data until authentication/session behaviour, workspace isolation, Gmail OAuth and historical pagination, extraction review, signed document access, report accuracy, backups and privacy/retention have been tested end to end. Do not describe reports as audited financial statements, tax advice or bank-certified balances.
