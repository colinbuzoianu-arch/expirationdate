// Shared machinery for building a public demo tenant from the catalogue.
// Both prisma/seed-demo.ts (RO — Metalica Vest) and prisma/seed-demo-de.ts
// (DE — Müller Metalltechnik) are thin configs on top of this. Safe to run
// repeatedly: deletes any existing tenant with the given slug (cascades)
// and best-effort cleans up its storage objects first, so running twice
// leaves exactly one tenant per slug, never two, never an orphaned pile of
// evidence files. Dates are generated relative to `now`, never absolute.

import { randomUUID, randomBytes, createHash } from "node:crypto";
import { db } from "../lib/db";
import { createAdminClient } from "../lib/supabase/admin";
import { matchCatalogue } from "../lib/catalogue/matcher";
import type { CatalogueEntry, IntakeAnswers, ProposedObligation } from "../lib/catalogue/types";

const EVIDENCE_BUCKET = "evidence";

export interface DemoOwnerSeed {
  email: string;
  name: string;
  role: string; // matches CatalogueEntry.suggestedOwnerRole
}

export interface DemoTenantConfig {
  slug: string;
  companyName: string;
  siteName: string;
  country: string;
  areas: string[];
  owners: DemoOwnerSeed[];
  intakeAnswers: IntakeAnswers;
  catalogue: CatalogueEntry[];
  /** Kept as the badly-overdue flavour item, regardless of catalogue order. */
  badlyOverdueCatalogueId: string;
  demoUserEmailEnvVar: string;
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(9, 0, 0, 0);
  return d;
}

function daysAgo(days: number): Date {
  return daysFromNow(-days);
}

function approxCycleDays(recurrence: string | null): number {
  switch (recurrence) {
    case "P1Y":
      return 365;
    case "P2Y":
      return 730;
    case "P3Y":
      return 1095;
    case "P6M":
      return 182;
    case "P90D":
      return 90;
    default:
      return 365;
  }
}

/** Resolves a demo Supabase auth user by email. Never creates one silently. */
async function findAuthUserByEmail(email: string): Promise<string> {
  const admin = createAdminClient();
  let page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`Failed to list Supabase auth users: ${error.message}`);
    const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match.id;
    if (data.users.length < 200) break;
    page += 1;
  }
  throw new Error(
    `No Supabase auth user found for "${email}". ` +
      "Create it first (Supabase dashboard → Authentication → Users, email confirmed) — " +
      "the seed will not create one silently."
  );
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(new RegExp("[\\u0300-\\u036f]", "g"), "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
}

function tinyPdf(): Buffer {
  return Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
      "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
      "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\n" +
      "trailer<</Size 4/Root 1 0 R>>\n%%EOF",
    "utf-8"
  );
}

interface SeededObligation extends ProposedObligation {
  ownerIdx: number;
  offsetDays: number;
}

function ownerIndexForRole(owners: DemoOwnerSeed[], role: string | undefined): number {
  if (!role) return 0;
  const idx = owners.findIndex((o) => o.role === role);
  return idx >= 0 ? idx : 0;
}

/**
 * Runs the real matcher against the tenant's answers, then assigns dates:
 * 3 overdue (one badly, ~42 days — kept as the flavour item regardless of
 * catalogue ordering), 7 expiring inside 60 days, the rest spread evenly
 * across 6–30 months.
 */
function buildObligationSeeds(config: DemoTenantConfig): SeededObligation[] {
  const proposals = matchCatalogue(config.intakeAnswers, config.catalogue);

  const flavourIdx = proposals.findIndex((p) => p.catalogueId === config.badlyOverdueCatalogueId);
  const ordered =
    flavourIdx >= 0
      ? [proposals[flavourIdx], ...proposals.slice(0, flavourIdx), ...proposals.slice(flavourIdx + 1)]
      : proposals;

  const OVERDUE_OFFSETS = [-42, -14, -6];
  const SOON_OFFSETS = [9, 16, 23, 31, 38, 47, 55];
  const validCount = Math.max(1, ordered.length - OVERDUE_OFFSETS.length - SOON_OFFSETS.length);

  return ordered.map((p, i) => {
    let offsetDays: number;
    if (i < OVERDUE_OFFSETS.length) {
      offsetDays = OVERDUE_OFFSETS[i];
    } else if (i < OVERDUE_OFFSETS.length + SOON_OFFSETS.length) {
      offsetDays = SOON_OFFSETS[i - OVERDUE_OFFSETS.length];
    } else {
      const validIdx = i - OVERDUE_OFFSETS.length - SOON_OFFSETS.length;
      offsetDays = Math.round(180 + (validIdx * 720) / Math.max(1, validCount - 1));
    }
    return { ...p, ownerIdx: ownerIndexForRole(config.owners, p.suggestedOwnerRole), offsetDays };
  });
}

export async function seedDemoTenant(config: DemoTenantConfig): Promise<void> {
  const demoEmail = process.env[config.demoUserEmailEnvVar];
  if (!demoEmail) throw new Error(`${config.demoUserEmailEnvVar} is not set.`);

  console.log(`[${config.slug}] Resolving demo auth user for ${demoEmail}...`);
  const demoAuthUserId = await findAuthUserByEmail(demoEmail);

  const admin = createAdminClient();

  const previous = await db.tenant.findFirst({ where: { slug: config.slug } });
  if (previous) {
    const evidence = await db.evidence.findMany({
      where: { obligation: { tenantId: previous.id } },
      select: { storagePath: true },
    });
    if (evidence.length > 0) {
      try {
        await admin.storage.from(EVIDENCE_BUCKET).remove(evidence.map((e) => e.storagePath));
      } catch (err) {
        console.warn(`[${config.slug}] Storage cleanup for previous tenant failed (continuing):`, err);
      }
    }
    await db.tenant.delete({ where: { id: previous.id } }); // cascades
    console.log(`[${config.slug}] Deleted previous demo tenant ${previous.id}.`);
  }

  const tenant = await db.tenant.create({
    data: {
      name: config.companyName,
      slug: config.slug,
      country: config.country,
      market: config.country, // equal today; diverges only once AT/CH exist
      expiringSoonDays: 60,
      isDemo: true,
      intakeAnswers: config.intakeAnswers as object,
    },
  });
  console.log(`[${config.slug}] Created demo tenant ${tenant.id}.`);

  const site = await db.site.create({
    data: { tenantId: tenant.id, name: config.siteName },
  });

  const owners = await Promise.all(
    config.owners.map((o) =>
      db.user.upsert({
        where: { email: o.email },
        create: { id: randomUUID(), email: o.email, name: o.name },
        update: { name: o.name },
      })
    )
  );

  // The demo auth user may never have actually logged into the app (the
  // normal path that upserts its app User row is the /auth/callback
  // handler) — upsert it here too, or the Membership FK below fails for a
  // demo account nobody has signed into yet.
  await db.user.upsert({
    where: { id: demoAuthUserId },
    create: { id: demoAuthUserId, email: demoEmail },
    update: {},
  });

  await db.membership.create({
    data: { tenantId: tenant.id, userId: demoAuthUserId, role: "VIEWER" },
  });

  const obligationSeeds = buildObligationSeeds(config);
  console.log(`[${config.slug}] Creating ${obligationSeeds.length} obligations from the catalogue...`);

  const created: { id: string; seed: SeededObligation; validUntil: Date }[] = [];
  for (const seed of obligationSeeds) {
    const validUntil = daysFromNow(seed.offsetDays);
    const row = await db.obligation.create({
      data: {
        tenantId: tenant.id,
        siteId: site.id,
        area: seed.suggestedArea ?? config.areas[created.length % config.areas.length],
        type: seed.type,
        subjectType: seed.subjectType,
        subjectLabel: seed.subjectLabel,
        title: seed.title,
        validUntil,
        recurrence: seed.recurrence,
        ownerId: owners[seed.ownerIdx].id,
        catalogueId: seed.catalogueId,
      },
    });
    created.push({ id: row.id, seed, validUntil });
  }

  // --- Evidence: ~12 rows on the obligations most likely to be clicked
  // (the 3 overdue + 7 soon + 2 valid). First 4 get a real tiny PDF
  // uploaded to storage; the rest are metadata-only, per the brief.
  const evidenceTargets = [...created.slice(0, 10), created[10], created[15 % created.length]].filter(
    Boolean
  );

  console.log(`[${config.slug}] Seeding ${evidenceTargets.length} evidence rows...`);
  for (let i = 0; i < evidenceTargets.length; i++) {
    const target = evidenceTargets[i];
    const fileName = `${target.seed.catalogueId.toLowerCase()}-${slugify(target.seed.subjectLabel)}.pdf`;
    const storagePath = `tenants/${tenant.id}/obligations/${target.id}/${randomUUID()}-${fileName}`;

    let sha256: string;
    if (i < 4) {
      const buffer = tinyPdf();
      sha256 = createHash("sha256").update(buffer).digest("hex");
      try {
        await admin.storage
          .from(EVIDENCE_BUCKET)
          .upload(storagePath, buffer, { contentType: "application/pdf", upsert: true });
      } catch (err) {
        console.warn(`[${config.slug}] Evidence upload failed for ${fileName} (continuing, metadata only):`, err);
      }
    } else {
      sha256 = randomBytes(32).toString("hex");
    }

    await db.evidence.create({
      data: {
        obligationId: target.id,
        fileName,
        storagePath,
        sha256,
        uploadedAt: daysAgo(Math.floor(Math.random() * 60) + 5),
      },
    });
  }

  // --- Audit trail: ~30 rows over the past 90 days. The audit trail is
  // half the pitch; an empty one undercuts it.
  console.log(`[${config.slug}] Seeding audit history...`);
  const overdueAndSoon = created.slice(0, 10);
  const validRows = created.slice(10);

  const createdEvents = [...overdueAndSoon, ...validRows.slice(0, 8)];
  for (let i = 0; i < createdEvents.length; i++) {
    const row = createdEvents[i];
    await db.auditLog.create({
      data: {
        tenantId: tenant.id,
        actorId: owners[row.seed.ownerIdx].id,
        action: "obligation.created",
        entity: "Obligation",
        entityId: row.id,
        after: { title: row.seed.title, validUntil: row.validUntil.toISOString() },
        createdAt: daysAgo(90 - Math.floor((i / createdEvents.length) * 45)),
      },
    });
  }

  const updatedRows = validRows.slice(8, 16);
  for (let i = 0; i < updatedRows.length; i++) {
    const row = updatedRows[i];
    const area = row.seed.suggestedArea ?? config.areas[0];
    const fromArea = config.areas[(config.areas.indexOf(area) + 1) % config.areas.length];
    await db.auditLog.create({
      data: {
        tenantId: tenant.id,
        actorId: owners[(row.seed.ownerIdx + 1) % owners.length].id,
        action: "obligation.updated",
        entity: "Obligation",
        entityId: row.id,
        before: { area: fromArea },
        after: { area },
        createdAt: daysAgo(44 - Math.floor((i / updatedRows.length) * 34)),
      },
    });
  }

  const renewedRows = validRows.filter((r) => r.seed.recurrence).slice(16, 20);
  for (let i = 0; i < renewedRows.length; i++) {
    const row = renewedRows[i];
    const before = new Date(row.validUntil);
    before.setUTCDate(before.getUTCDate() - approxCycleDays(row.seed.recurrence));
    await db.auditLog.create({
      data: {
        tenantId: tenant.id,
        actorId: owners[row.seed.ownerIdx].id,
        action: "obligation.renewed",
        entity: "Obligation",
        entityId: row.id,
        before: { validUntil: before.toISOString() },
        after: { validUntil: row.validUntil.toISOString() },
        createdAt: daysAgo(9 - i * 2),
      },
    });
  }

  const totalAudit = createdEvents.length + updatedRows.length + renewedRows.length;
  console.log(
    `[${config.slug}] Done. Tenant "${tenant.name}" (${tenant.id}): ${created.length} obligations, ` +
      `${evidenceTargets.length} evidence rows, ${totalAudit} audit rows.`
  );
}
