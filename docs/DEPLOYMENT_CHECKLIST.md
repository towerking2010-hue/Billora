# Billora deployment checklist

Billora's code and CI are in GitHub, but the cloud services must be configured before real financial data is used.

## 1. Create Supabase project
1. Create a Supabase project.
2. In Project Settings → API, copy the project URL, publishable/anon key and service-role key.
3. For the connected Billora Supabase project, the initial schema is present and migrations 0002–0018 have been applied and verified. Do not rerun 0001 against this project. Keep future migration files committed and applied in order.
4. Configure Auth → URL Configuration with your final app URL and callback routes.
5. Configure production SMTP for email confirmation, password reset and workspace invitations.
6. Review Storage policies and enable automated backups / point-in-time recovery appropriate to your plan.

## 2. Deploy the web app
1. Import towerking2010-hue/Billora into Vercel.
2. Set these environment variables in Vercel (Production and Preview only where appropriate):
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
   - NEXT_PUBLIC_APP_URL
   - SUPABASE_SERVICE_ROLE_KEY
   - GMAIL_TOKEN_ENCRYPTION_KEY
   - GOOGLE_CLIENT_ID
   - GOOGLE_CLIENT_SECRET
   - GOOGLE_REDIRECT_URI (must exactly match the Google OAuth client's callback URL)
   - GEMINI_API_KEY (optional for AI)
   - GEMINI_MODEL (optional; default is gemini-3.8-flash)
3. Generate GMAIL_TOKEN_ENCRYPTION_KEY with: openssl rand -base64 32
4. Redeploy after setting environment variables.
5. Never put the service-role key, Google client secret, Gemini API key or token-encryption key in NEXT_PUBLIC variables, browser code, GitHub commits or chat messages.

## 3. Configure Google Gmail access
Follow GMAIL_SETUP.md:
- Enable Gmail API in Google Cloud.
- Configure the OAuth consent screen and authorized domain.
- Add the exact redirect URI https://YOUR_APP_DOMAIN/api/gmail/callback.
- Use the gmail.readonly scope only.
- Complete Google's verification and any applicable restricted-scope security assessment before inviting public users.

## 4. Configure AI extraction and assistant
- Create a Gemini API key in Google AI Studio and set GEMINI_API_KEY on the server.
- Document extraction and assistant answers send the selected document or workspace financial records to Google's Gemini API. Make this clear in your privacy policy and user consent.
- AI values remain unverified until a user reviews them.

## 5. Production validation before real data
- Test sign-up, email confirmation, password reset and workspace invitations using real SMTP.
- Test two separate users and confirm they cannot access each other's workspace rows or documents.
- Test owner/admin/member/viewer permissions.
- Test Gmail OAuth, revocation, incremental batches, duplicate handling and reconnect behavior.
- Test PDF/image/CSV extraction with deliberately incorrect and incomplete examples.
- Test monthly and project PDF generation and secure signed preview/download.
- Verify backups, recovery, data deletion/export, monitoring, privacy policy and incident response.
- Complete an independent security review. Do not market reports as audited accounts or tax advice.

## Current limits
- Initial Gmail history search is limited to the most recent 18 months and processes 25 messages per manual batch. Continue pressing Sync next batch until caught up.
- Bank-statement extraction creates draft rows; it does not reconcile opening/closing balances or connect directly to banks.
- No scheduled background Gmail sync or automatic monthly report scheduler yet.
- Currency conversion is not performed. Reports include only verified entries in the selected workspace/report currency.
- The app is responsive and has an installable PWA manifest; sensitive data is not cached for offline use.
