# Billora

**Every transaction. Every document. One place.**

Billora is a multi-user financial intelligence platform for individuals and businesses. It brings together financial email discovery, durable document storage, transaction organization, project accounting and explainable monthly reporting.

## Product principles
- Financial records are traceable to original source documents.
- AI extraction is assistive: uncertain values require human review.
- Each user's data is isolated and private by default.
- Original documents are preserved independently of Gmail and device galleries.
- Reports distinguish verified facts, estimates and AI-generated observations.

## Planned stack
- Next.js App Router + TypeScript
- Tailwind CSS
- PostgreSQL + Supabase Auth / private object storage
- Google OAuth + Gmail API (least-privilege scopes)
- Background processing for imports, OCR and report generation
- Server-side PDF and spreadsheet exports

## Development
```bash
npm install
npm run dev
```

## Status
The repository foundation and product specification are being established. Gmail integration, persistent storage, authentication, accounting workflows and production security are not yet implemented. Never connect real financial accounts to an unverified deployment.

See [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and [docs/ROADMAP.md](docs/ROADMAP.md).
