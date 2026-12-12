# Supabase setup

Migrations 0001–0017 create user profiles, personal and business workspaces, membership, projects, document metadata, financial transactions, audit events, monthly report snapshots, Gmail connection/import metadata, extraction fields, and a private document bucket. Apply them in numeric order.

## 1. Create a project
1. Create a Supabase project in the region appropriate for your users.
2. In Project Settings → API, copy the Project URL and publishable/anon key.
3. Copy `.env.example` to `.env.local` and fill in the Supabase URL, publishable/anon key and server-only service-role key.
4. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only. It bypasses row-level security and must never be placed in a `NEXT_PUBLIC_*` variable, browser bundle, client component, or public repository.

## 2. Apply the migration
For the connected Billora project, the initial 0001 schema was already present. Migrations 0002–0018 have now been applied and verified through the Supabase integration. Do not rerun 0001 in this live database. For a fresh project, use the CLI to apply all migration files after reviewing the baseline migration and the current migration history.

## 3. Configure authentication
In Authentication → URL Configuration:
- Site URL: your local URL during development, then your verified production URL.
- Add redirect URLs for `http://localhost:3000/auth/callback` and your production `/auth/callback` URL.
- Configure email confirmation and SMTP before inviting real users. Use a trusted SMTP provider for production delivery.

## 4. Run locally
```bash
npm install
npm run dev
```

Open `/signup` to create an account or `/login` to sign in. The database trigger creates a profile and a personal workspace for each new user.

## Storage and security notes
- The `billora-documents` bucket is private and has a 25 MiB object limit.
- Upload object paths must begin with the workspace UUID, followed by a generated opaque filename, for example `WORKSPACE_UUID/random-uuid.pdf`.
- Document uploads are validated and written through authenticated server routes. Browser users receive only short-lived signed access URLs; do not make this bucket public or expose permanent public URLs.
- The SQL policies enforce workspace membership and role-based writes. Review them with security tests before production.
- The migrations create integration metadata and policies, but do not configure Google OAuth, Gmail API access, Gemini API access, SMTP delivery, bank connections, or hosting environment secrets. Those must be configured separately.
- The Gmail pagination cursor is stored server-side and is not exposed to browser clients.
- The Supabase service-role key is highly privileged. Rotate it immediately if it is ever exposed.
- Do not upload real financial documents until the project has been configured, policies reviewed and tested, and backups/retention configured.


## Additional server secrets
For Gmail and AI features, add the server-only values from .env.example to your deployment environment:
- SUPABASE_SERVICE_ROLE_KEY (never expose this in browser code)
- GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI
- GMAIL_TOKEN_ENCRYPTION_KEY (32 random bytes, base64 encoded)
- GEMINI_API_KEY (optional; needed for document extraction)

See docs/GMAIL_SETUP.md for the Google Cloud configuration. The browser only receives the Supabase publishable/anon key.
