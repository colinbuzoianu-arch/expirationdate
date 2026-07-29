# GED — Get Expiration Date

Safety & health compliance expiry radar. A Verumsell SRL product.
Next.js (App Router) · TypeScript · Prisma · Supabase.

The landing page and a demo dashboard run immediately on mock data — **no database
required** to see it working. Wire Supabase when you're ready to make it real.

## Run it locally

Requires **Node.js 18.17+** (Node 20 recommended).

```bash
npm install
npm run dev
```

Then open:

- http://localhost:3000 — the GED landing page (English)
- http://localhost:3000/ro — Romanian landing page
- http://localhost:3000/de — German landing page
- http://localhost:3000/dashboard — the demo dashboard (working category filter, mock data)

## Open in VS Code + Claude Code

```bash
code .            # open the folder in VS Code
```

`CLAUDE.md` in the root gives Claude Code the full project context — the architecture
rule (one generic obligation entity), the GDPR/tenant constraints, the brand tokens,
and the MVP roadmap. Start Claude Code in this folder and ask it to pick up the next
step from `CLAUDE.md`.

## Wire the data layer (when ready)

1. Copy the env template and fill in your Supabase values:
   ```bash
   cp .env.example .env
   ```
2. Push the schema to your database:
   ```bash
   npx prisma migrate dev --name init
   ```
3. Add a Prisma client singleton (`lib/prisma.ts`), then replace `lib/mockData.ts`
   in the dashboard with tenant-scoped Prisma queries.

Useful scripts: `npm run db:studio` (Prisma Studio), `npm run db:generate`.

## Project structure

```
app/
  layout.tsx           Root layout + fonts + favicon
  globals.css          The full GED design system (brand tokens live here)
  page.tsx             Landing page (English, default at /)
  ro/                  Romanian landing page (/ro) + its own metadata
  de/                  German landing page (/de) + its own metadata
  dashboard/page.tsx   Demo dashboard (mock data, working filter, English only)
components/
  TagGlyph.tsx         The GED brand mark (tag glyph + status dot)
public/
  favicon.svg          GED mark, used as the site favicon
  verumsell-logo.png    Verumsell SRL wordmark, shown small in the footer
lib/
  mockData.ts          Demo obligations — swap for real queries
  ged-*.svg, GED_logo_*  Brand mark source files and design rationale
prisma/
  schema.prisma        The generic-obligation data model (multi-tenant)
CLAUDE.md              Context + roadmap for Claude Code
```

## What's intentionally not built yet

Auth, database wiring, obligation CRUD, the email alert engine, CSV import, audit
export, and all integrations/OCR are on the roadmap in `CLAUDE.md` — designed for,
not built. The two email-capture inputs on the landing page are not wired; point them
at your capture of choice.

---
© 2026 Verumsell SRL · Timișoara, Romania
