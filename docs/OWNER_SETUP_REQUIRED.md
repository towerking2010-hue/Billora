# Billora — setup actions required from the owner

The codebase is ready for external service configuration, but the live product cannot be verified until these owner-controlled accounts are configured. **Do not send passwords, service-role keys, OAuth client secrets or encryption keys in chat or commit them to GitHub.**

## 1. Create the Supabase project

1. Create a project at https://supabase.com/dashboard.
2. Choose a region close to your expected users. Wait until the database is ready.
3. Open **Project Settings → API**.
4. Copy the Project URL and publishable/anon key into your private environment configuration.
5. Copy the service-role key into the server-only environment variable SUPABASE_SERVICE_ROLE_KEY. Never prefix it with NEXT_PUBLIC_.
6. The initial 0001 schema is already present in the configured project. Migrations 0002–0022 have been applied through the Supabase integration and verified. Migration 0021 removes anonymous-role grants on public tables, sequences and functions. Migration 0022 removes TRUNCATE, TRIGGER and REFERENCES grants from authenticated browser users while preserving the application's SELECT/INSERT/UPDATE/DELETE grants and RLS policies. Do not rerun 0001 against this database. Future schema changes should use the repository migration workflow.

7. In **Authentication → URL Configuration**, set the Site URL and add /auth/callback to the allowed redirect URLs for local development and the final production host.
8. Configure a real SMTP sender before relying on confirmation, password-reset or invitation emails.
9. In **Authentication → Security and Protection**, enable **Leaked Password Protection** if the project plan exposes the setting. This rejects passwords found in known breach datasets. If the control is unavailable on the current plan, record that as an accepted launch limitation and require strong unique passwords plus MFA for privileged Google/Supabase accounts.

Required Supabase environment values:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY (server only)

The database advisor may flag four SECURITY DEFINER functions as executable by authenticated users. The two membership helpers are intentionally callable because workspace RLS policies use them; they use an empty search_path and constrain checks to auth.uid(). The workspace creation and invitation acceptance functions are also intentional authenticated entry points and validate the caller identity. Do not revoke their authenticated EXECUTE grants without first replacing the dependent signup/invitation flows and RLS policies. Re-review their definitions and grants during any security audit.

## 2. Enable document extraction and the assistant

1. Create a Gemini API key in Google AI Studio.
2. Add GEMINI_API_KEY to the server environment.
3. Optionally set GEMINI_MODEL; otherwise Billora uses its configured default.

The key must remain server-side. AI extraction creates suggestions and draft ledger entries; it must never be treated as verification.

## 3. Connect Gmail (when ready)

1. Create a Google Cloud project and enable the Gmail API.
2. Configure the OAuth consent screen and create a Web application OAuth client.
3. Add the redirect URI https://YOUR_HOST/api/gmail/callback (and the local callback URI for development).
4. Configure these server-only variables:
   - GOOGLE_CLIENT_ID
   - GOOGLE_CLIENT_SECRET
   - GOOGLE_REDIRECT_URI
   - GMAIL_TOKEN_ENCRYPTION_KEY
5. Generate the encryption key locally with openssl rand -base64 32. Store it only in the hosting provider's encrypted environment-variable settings.
6. Billora requests Gmail read-only access. Google verification and any applicable restricted-scope security assessment must be completed before public Gmail onboarding.

Do not connect a real financial mailbox until the production domain, privacy disclosures, Supabase policies and backups have been checked.

## 4. Deploy the web app

1. Import towerking2010-hue/Billora into Vercel.
2. Add all required environment variables in Vercel's encrypted project settings.
3. Deploy and test sign-up, sign-in, password reset, workspace isolation, document upload/download, extraction, ledger review, project reports and monthly reports using test data.
4. Add your final production URL to Supabase Auth redirect URLs and Google OAuth redirect URIs.

NEXT_PUBLIC_APP_URL must match the deployed origin.

## 5. Legal and operational details needed before public launch

The following cannot be invented in code. The owner must provide and approve:
- Legal business/controller name and jurisdiction.
- A monitored support/privacy contact email.
- Public privacy policy and terms URLs.
- Data retention and deletion schedule.
- Backup/restore plan and incident contact.
- Google OAuth verification materials and any required security assessment.

Billora currently imports Gmail message text and attachments into its own private storage. Disconnecting Gmail does not erase imported copies. A production-ready self-service retention/export/deletion process and reviewed privacy policy are release blockers.

## What not to do yet

- Do not use real bank statements or customer financial records in an unverified deployment.
- Do not expose the Supabase service-role key, Google client secret, Gemini key or Gmail token-encryption key.
- Do not advertise Billora reports as audited financial statements, tax advice or bank-certified balances.
