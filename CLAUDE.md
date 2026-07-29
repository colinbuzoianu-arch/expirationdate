# GED — Get Expiration Date · project context for Claude Code

GED is a **safety & health compliance expiry radar**. It makes sure no workplace
safety obligation ever lapses unseen. A Verumsell SRL product, aimed at SME EHS/HR
managers in Romania and the DACH region. Lives at `getexpirationdate.com`.

## What GED is NOT
Not a medical / occupational-health records system. **Do not add medical fitness,
health data, or fișa de aptitudine handling** — that is a different product (Buzomed).
GED stores dates and evidence, never health detail.

## The one architectural rule
There is a **single generic `Obligation` entity** (see `prisma/schema.prisma`).
Training, PPE, ISCIR, permits, chemical-sheet reviews, ISO audits, electrical checks,
insurance — they are all just a `type` on the same row, with a subject, a validity
window, an owner, and evidence. **Never** create per-category tables. Adding a new
obligation class is a config/enum change.

## GDPR by design
Store the obligation and its `validUntil` window only. Minimise personal data to what
a reminder needs (a name + an email for the owner). No sensitive detail behind the
obligation. EU data residency (Supabase EU region). Right to erasure + export.

## Tenant isolation
Everything is scoped by `tenantId`. Enforce Postgres row-level security (RLS) in
Supabase keyed on the tenant. Every query filters by tenant.

## Stack
Next.js 14 (App Router) · TypeScript · Prisma · Supabase (Postgres + Auth + Storage
+ RLS) · deploy on Vercel. Transactional email later via Resend/Postmark. Claude API
reserved for Phase-2 OCR + a thin assistant.

## MVP scope — build now
1. Multi-tenant orgs + RBAC (Admin / Manager / Viewer).
2. Obligation register: CRUD over the generic entity, by type, linked to a subject.
3. Recurrence rules so renewals auto-generate the next cycle.
4. Traffic-light dashboard (valid / expiring soon / overdue), filter by area/owner/type.
5. Email alert engine at 60 / 30 / 7 days, escalate to owner on lapse.
6. Evidence upload (Supabase Storage) per obligation.
7. One-click audit export (PDF/CSV) with evidence references.
8. CSV import ("upload your spreadsheet → live radar") — the adoption unlock.
9. Localisation RO / DE / EN from the start.
10. Immutable audit log of changes.

## Deferred — design seams, do NOT build yet
- OCR: read `validUntil` off certificate PDFs first (Claude vision), then physical
  label/nameplate OCR later. Seam: `Evidence.extractedFields` (Json) already exists.
- Integrations: Personio/BambooHR (HRIS), SSO (Entra/Google), Teams/Slack, calendar.
- Public REST + webhook API (makes GED the front door to the wider Verumsell EHS stack).
- Thin AI assistant ("what's overdue", "draft the reminder email").

## Brand tokens (keep UI consistent — defined in app/globals.css)
- Colours: `--ink #16211C`, `--paper #ECEFE9`, brand green `--signal #1E7A49`;
  status green `#2E9E5B` / amber `#E3A017` / red `#CE4331` (status colours are for
  validity states only).
- Type: Archivo (display), IBM Plex Sans (body), IBM Plex Mono (all dates/data).
- Signature: the inspection-tag glyph + traffic-light status chip. Voice: plain,
  audit-anxious-but-calm; the recurring line is "keep everything in the green."

## Current state of this repo
- `app/page.tsx` — the landing page (client component, faithful to the brand).
- `app/dashboard/page.tsx` — a demo dashboard with a working category filter, on mock
  data (`lib/mockData.ts`). This is the starting point for the real dashboard.
- `prisma/schema.prisma` — the data model, ready for `prisma migrate`.
- No auth, no DB wiring, no API routes yet. The two email inputs are not wired.

## Suggested next steps
1. Wire Supabase: fill `.env`, `npx prisma migrate dev`, add a Prisma client singleton
   in `lib/prisma.ts`.
2. Auth (Supabase Auth) + tenant/membership bootstrap.
3. Replace `lib/mockData.ts` with tenant-scoped Prisma queries; add obligation CRUD.
4. Status derivation (valid/soon/overdue from `validUntil`) + the email alert job.
5. CSV import → obligations. Then audit export (PDF).
