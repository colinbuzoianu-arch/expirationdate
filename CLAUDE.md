# GED — Get Expiration Date · project context for Claude Code

GED is a **safety & health compliance expiry radar**: no workplace safety obligation
lapses unseen. A Verumsell SRL product for SME EHS/HR managers in Romania and DACH.
Live at `getexpirationdate.com`. Repo: `colinbuzoianu-arch/expirationdate` (branch
`main`, Vercel deploys on push).

Read this whole file before changing anything. The rules in **bold** are the ones
that have bitten before.

---

## 1. What GED is — and is not

GED stores **dates and evidence**: an obligation, who/what it is about, its validity
window, an owner, and proof. Nothing more.

**GED never holds health data.** No medical fitness, no fișa de aptitudine, no
diagnoses, no medical certificates. That is a different product (Buzomed). This is
enforced in code, keep it that way:
- `lib/ocr/extract.ts` asks the model to flag medical documents (`isMedical`);
  `parseExtractedFields` then returns nothing.
- `extractCertificateAction` deletes such a file at once (`removeMedicalEvidence` +
  `removeEvidenceFiles`) and records only `evidence.removed_medical` with the hash.
- Every upload surface shows `evidence.noHealthData`. Any new upload surface must too.

## 2. The one architectural rule

A **single generic `Obligation` entity** (`prisma/schema.prisma`). Training, PPE,
ISCIR, fire safety, electrical, SDS reviews, ISO audits, work at height,
authorisations, insurance, custom: all a `type` on the same row. **Never create
per-category tables.** A new class is an enum value + catalogue/i18n entries
(`lib/catalogue`, `lib/domain/categories.ts`).

## 3. Stack

Next.js 14 (App Router, server actions) · TypeScript · Prisma 5 · Supabase (Postgres,
Auth, Storage) · Vercel (crons in `vercel.json`: `/api/cron/alerts` 07:00,
`/api/cron/demo-reset` 03:00) · email over **SMTP via nodemailer** (`lib/email/send.ts`,
env `SMTP_HOST/PORT/USER/PASS`, `ALERT_FROM_EMAIL`) · Claude API for certificate OCR
(`ANTHROPIC_API_KEY`). Required env is checked by `lib/env.ts`.

## 4. Rules for every change

### Tenancy and security
- Everything is scoped by `tenantId`. Every query filters by it; RLS backs it up.
- **Any id that comes from a form is untrusted.** Before linking it, prove it is in
  the caller's tenant (`assertRefsInTenant` in `lib/data/obligations.ts` for owner and
  site; `isTenantEvidencePath` in `lib/data/evidence.ts` for storage paths:
  `tenants/<tenantId>/…`, no `..`).
- Writes go through `mutate(ctx, permission, fn, auditFn)` in `lib/data/index.ts`.
  It blocks the demo tenant, checks RBAC (`lib/auth/rbac.ts`: Admin / Manager /
  Viewer), and writes the audit row **in the same transaction**. Do not write around it.
- The service-role Supabase client is only `createAdminClient()` in
  `lib/supabase/admin.ts`. Lint forbids reading the key anywhere else.

### No new migrations unless truly needed
**Vercel does not run `prisma migrate` on deploy.** A schema change ships broken until
someone migrates production by hand. Prefer, in order: existing columns and Json
fields; Supabase auth `app_metadata` for per-user settings (see
`lib/auth/digestPrefs.ts`); the `AuditLog` table for history; cookies for UI state.
If a migration is unavoidable, say so loudly in the commit and to Colin.

### Language: RO / DE / EN everywhere
- All UI text comes from `lib/i18n/app.en.ts` (defines `I18nKey`) with `app.ro.ts`
  and `app.de.ts` typed against it. **Add every key to all three files.** No
  hard-coded English in components.
- Counts use `plural(t, locale, key, n)` (one/few/other). Romanian needs “de” from 20:
  “20 de obligații”.
- Dates and data are set in IBM Plex Mono via the formatters in `lib/domain/format.ts`.
- Language is chosen by URL (`/ro`, `/de`; `/` redirects), then the `ged_lang` cookie —
  set **only** by a click on the RO · DE · EN switcher, never by visiting a sandbox — then
  geo (RO → ro; DE/AT/CH/LI → de; elsewhere en). Tested in `tests/i18n/middleware-geo.test.ts`.
- `tests/ui/*language*.test.tsx` fail if English leaks into the RO/DE app. Keep them green.

### The sandbox mirrors the app
`/sandbox` (and `/de/sandbox`, `/en/sandbox`) is a fully client-side copy of the app on
seeded data (`lib/sandbox/store.tsx`, `seed.ts`, `seed.de.ts`, views in
`app/sandbox/_views/`). Prospects in RO, DE and the US judge GED by it. **Any
user-visible feature added to the dashboard needs its sandbox counterpart in the same
change**, in all three languages. Server-only rules get a faithful stand-in where a
visitor can see them: Privacy runs on `lib/sandbox/privacy.ts`, and the health-data rule
refuses files by name (`looksMedical` in `lib/sandbox/documents.ts`), since the sandbox
never reads file bytes.

### GDPR
- Store only what a reminder needs: a name and an email for the owner.
- Admins have **Privacy** (`/dashboard/privacy`, `lib/data/privacy.ts`): find a person
  by name/email, download a JSON export, or erase. Erasure replaces the name, email and
  user id with a pseudonym everywhere (obligation titles and subjects, generated
  documents, audit JSON, alert logs), withdraws ownership, removes membership, deletes
  the login if no other organisation has it, optionally deletes evidence files.
  Obligations themselves stay (legal retention).
- **New tables or Json fields that can hold a person's name or email must be added to
  `findPersonalData` and `erasePersonalData`**, with a test.
- EU data residency (Supabase EU region).

## 5. What exists (December 2026)

**Landing pages** `/`, `/ro`, `/de`: one server component (`components/landing/Landing.tsx`,
CSS scoped under `.lp` in `landing.css`), all text in `lib/landing/copy.ts` — each language
written with its own search keywords, not translated from English. SEO: per-language
title/description/canonical/hreflang (`lib/landing/metadata.ts`), JSON-LD (Organization,
SoftwareApplication, FAQPage), Open Graph images (`opengraph-image.tsx`), `<html lang>` from
the middleware, `robots.ts` keeps app/sandbox/demo out of the index. **No sandbox or demo
links on public pages** (Colin sends those himself). **Free obligations check** at
`/safety-obligations-check`, `/ro/verificare-obligatii-ssm`, `/de/arbeitsschutz-pflichten-check`
(`components/landing/check/`): a client-side quiz over the same catalogue engine as the setup
wizard (`matchCatalogue`), results grouped by type with legal basis and cycle, "Save as PDF"
via print CSS, nothing stored; below it, server-rendered SEO content (every employer's
obligations straight from the catalogue, how it works, FAQ) and JSON-LD (WebApplication,
BreadcrumbList, FAQPage). Text in `lib/landing/check-copy.ts`; claims there must match the
catalogue. Shared top bar: `components/landing/SiteNav.tsx` · Supabase auth + onboarding/setup wizard · team invites and
roles · obligation register with CRUD, recurrence (`lib/domain/recurrence.ts`), bulk
actions · Today view with traffic-light status, compliance trend, “my obligations” ·
subjects view · month calendar + per-user `.ics` feed (`/api/calendar/[token]`) ·
notification bell · alert engine at 60/30/7 days with escalation, weekly digest with
unsubscribe · **Teams / Slack channel posts** (one message per company after the nightly
emails, `lib/alerts/channels.ts`; webhook URLs only on the providers' hosts,
`lib/channels/url.ts`; stored sealed in `channels.updated` audit rows,
`lib/data/channels.ts`) · **Sign in with Microsoft** (Supabase `azure` provider; the button
shows only with `AUTH_MICROSOFT=1`) · evidence upload, certificate OCR, phone **Scan** flow · CSV/XLSX import ·
audit log and activity feed · audit export · **inspection pack** (`/dashboard/inspection`:
readiness + one ZIP with read-me, register, audit PDF and every evidence file; built by
`lib/export/inspection.ts` + `lib/export/zip.ts`, served from storage when large) ·
**QR inspection tags** (`/dashboard/tags` prints A4 sheets; `/t/<id>.<hmac>` is the public
status page, never for PERSON subjects, signed with CRON_SECRET in `lib/tags/token.ts`) ·
document generator · Privacy/GDPR ·
demo tenants (RO/DE, reset nightly) · client-side sandboxes RO/DE/EN (incl. Privacy
and the health-data refusal).

## 6. Not built yet

HRIS integrations (Personio/BambooHR), Google sign-in, public REST
API + webhooks, the thin AI assistant (“what's overdue”, “draft the reminder”),
nameplate/label OCR.

## 7. Brand (tokens in `app/globals.css`)

`--ink #16211C`, `--paper #ECEFE9`, brand green `--signal #1E7A49`. Status colours
green `#2E9E5B` / amber `#E3A017` / red `#CE4331` are **for validity states only**.
Type: Archivo (display), IBM Plex Sans (body), IBM Plex Mono (dates/data). Signature:
the inspection-tag glyph + traffic-light chip. Voice: plain, audit-anxious-but-calm;
“keep everything in the green.” Icons: lucide-react, sparingly.

## 8. Before you commit

```
npx tsc --noEmit && npm test && npm run lint && npm run build
```
All four must pass. Add tests next to the area you change (`tests/data`, `tests/ocr`,
`tests/ui`, …). Commit as Colin with a plain-English message explaining *why*.
Work on one feature at a time; when two sessions (cloud and local) both work on the
repo, pull before starting.
