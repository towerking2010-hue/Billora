# Gmail integration setup

Billora requests the Gmail **read-only** scope only. It never sends, deletes, labels, or modifies messages.

## Google Cloud configuration
1. Create/select a Google Cloud project and enable the Gmail API.
2. Configure the OAuth consent screen with the Billora application name, support contact, privacy policy URL and authorized domains.
3. Create an OAuth client ID for a Web application.
4. Add this exact redirect URI: `https://YOUR_APP_HOST/api/gmail/callback`.
5. Add the client ID, secret and redirect URI to the server environment. Never expose the client secret to browser code.
6. For production use, complete Google's verification and any applicable restricted-scope security assessment before inviting users.

## Required server environment
```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=https://YOUR_APP_HOST/api/gmail/callback
SUPABASE_SERVICE_ROLE_KEY=
GMAIL_TOKEN_ENCRYPTION_KEY=
```

Generate a 32-byte encryption key and base64-encode it, for example with `openssl rand -base64 32`. The key encrypts OAuth refresh tokens using AES-256-GCM. Keep it in your hosting provider's encrypted environment-variable store, back it up securely, and never commit it.

## What sync currently does
- Searches recent Gmail messages for financial keywords (up to 25 messages per batch, with a saved page cursor so users can continue subsequent batches; later syncs search incrementally from the previous sync date).
- Stores sender/subject/date/snippet and plain-text email body evidence for review.
- Saves meaningful email bodies as private searchable text documents, which can also be sent through the AI extraction workflow.
- Imports supported PDF, JPEG, PNG, WebP, CSV and Excel attachments (up to 25 MiB each, with a 100 MiB aggregate attachment cap per batch) into Billora's private document bucket.
- Checks attachment file signatures against the declared MIME type before storing them.
- Uses SHA-256 and Gmail source references to skip duplicate attachments.
- Gmail sync does not create ledger transactions automatically. Open imported documents in the vault, run AI extraction where supported, inspect the extracted values and evidence, then add draft ledger entries for human review.
- Each sync processes one page of up to 25 messages. If more results remain, select **Sync next batch** until the mailbox search is complete.
- The message body is stored as a private text document when it contains meaningful content. Users should be told clearly that this copies email content into Billora storage; deleting the original email does not delete the imported copy.

## Operational notes
- Gmail API quotas and OAuth verification requirements apply.
- Disconnecting removes the encrypted connection record; documents already imported remain in the Billora vault.
- Users can also revoke Billora's access in their Google Account.
- Do not connect production financial mailboxes until the Supabase migration, environment, storage policies, privacy policy and production deployment have been verified.


## AI extraction
Set GEMINI_API_KEY and optionally GEMINI_MODEL (default: gemini-3.5-flash-lite) in the server environment. Extraction currently accepts PDF, JPG, PNG, WebP and CSV up to 12 MiB. It returns proposed values, confidence, warnings and evidence quotes. It can prepare draft ledger entries, but it does not create verified ledger entries automatically. Excel documents remain stored and downloadable but are not yet parsed by the extraction endpoint.
