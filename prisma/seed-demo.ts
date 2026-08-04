// Builds (or rebuilds) the public demo tenant — Metalica Vest SRL. Safe to
// run repeatedly: it deletes any existing tenant with slug "demo" (cascades
// through everything) and best-effort cleans up its storage objects first,
// so running this twice leaves exactly one demo tenant, never two, and never
// an orphaned pile of evidence files. Dates are generated relative to `now`,
// never absolute — a reseed in eight months still shows the same 3 overdue
// and 7 expiring-soon obligations, just with fresh calendar dates.
//
// Run via `npm run db:seed:demo` (tsx, loads .env). Also invoked by
// app/api/cron/demo-reset/route.ts nightly.

import { randomUUID, randomBytes, createHash } from "node:crypto";
import type { ObligationType, SubjectType } from "@prisma/client";
import { db } from "../lib/db";
import { createAdminClient } from "../lib/supabase/admin";

const DEMO_SLUG = "demo";
const AREAS = ["Producție", "Mentenanță", "Logistică", "Facilities", "Laborator"];
const EVIDENCE_BUCKET = "evidence";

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

/** Resolves the demo Supabase auth user by email. Never creates one silently. */
async function findDemoAuthUserId(email: string): Promise<string> {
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
    `No Supabase auth user found for DEMO_USER_EMAIL="${email}". ` +
      "Create it first (Supabase dashboard → Authentication → Users, email confirmed) — " +
      "the seed will not create one silently."
  );
}

interface OwnerSeed {
  email: string;
  name: string;
}

const OWNER_SEEDS: OwnerSeed[] = [
  { email: "a.munteanu@metalicavest.ro", name: "A. Munteanu" }, // EHS Manager
  { email: "v.pop@metalicavest.ro", name: "V. Pop" }, // Maintenance Lead
  { email: "c.ionescu@metalicavest.ro", name: "C. Ionescu" }, // HR
];

interface ObligationSeed {
  type: ObligationType;
  subjectType: SubjectType;
  subjectLabel: string;
  title: string;
  area: string;
  recurrence: string | null;
  ownerIdx: number;
  offsetDays: number;
}

function buildObligationSeeds(): ObligationSeed[] {
  const seeds: ObligationSeed[] = [];

  // --- 3 overdue, one badly (~40 days) ---
  seeds.push({
    type: "WORK_AT_HEIGHT",
    subjectType: "PERSON",
    subjectLabel: "Echipa B — acces pe acoperiș",
    title: "Autorizație lucru la înălțime",
    area: "Mentenanță",
    recurrence: "P1Y",
    ownerIdx: 1,
    offsetDays: -42,
  });
  seeds.push({
    type: "FIRE_SAFETY",
    subjectType: "ASSET",
    subjectLabel: "Hala 3 — stingătoare",
    title: "Verificare stingătoare de incendiu",
    area: "Facilities",
    recurrence: "P1Y",
    ownerIdx: 0,
    offsetDays: -14,
  });
  seeds.push({
    type: "SDS_REVIEW",
    subjectType: "CHEMICAL",
    subjectLabel: "Cabină vopsitorie — solvenți",
    title: "Depozit solvenți — revizuire FDS",
    area: "Producție",
    recurrence: "P1Y",
    ownerIdx: 0,
    offsetDays: -6,
  });

  // --- 7 expiring inside 60 days ---
  seeds.push({
    type: "ISCIR",
    subjectType: "ASSET",
    subjectLabel: "Hala 1 — pod rulant 5t",
    title: "Pod rulant 5t — revizie ISCIR",
    area: "Producție",
    recurrence: "P2Y",
    ownerIdx: 1,
    offsetDays: 9,
  });
  seeds.push({
    type: "ELECTRICAL",
    subjectType: "ASSET",
    subjectLabel: "Hala 1 — tablou general",
    title: "Verificare PRAM — tablou general",
    area: "Facilities",
    recurrence: "P1Y",
    ownerIdx: 1,
    offsetDays: 16,
  });
  seeds.push({
    type: "TRAINING",
    subjectType: "PERSON",
    subjectLabel: "M. Radu — stivuitorist",
    title: "Reevaluare operator stivuitor",
    area: "Logistică",
    recurrence: "P2Y",
    ownerIdx: 2,
    offsetDays: 23,
  });
  seeds.push({
    type: "PPE",
    subjectType: "ASSET",
    subjectLabel: "Centuri de siguranță ×12",
    title: "Centuri de siguranță ×12 — durată de viață",
    area: "Mentenanță",
    recurrence: "P3Y",
    ownerIdx: 1,
    offsetDays: 31,
  });
  seeds.push({
    type: "FIRE_SAFETY",
    subjectType: "ASSET",
    subjectLabel: "Hala 1 — stingătoare",
    title: "Verificare stingătoare de incendiu",
    area: "Facilities",
    recurrence: "P1Y",
    ownerIdx: 0,
    offsetDays: 38,
  });
  seeds.push({
    type: "INSURANCE",
    subjectType: "DOCUMENT",
    subjectLabel: "Furnizor — Tehnogaz SRL",
    title: "Asigurare furnizor — reînnoire poliță",
    area: "Producție",
    recurrence: "P1Y",
    ownerIdx: 0,
    offsetDays: 47,
  });
  seeds.push({
    type: "PPE",
    subjectType: "ASSET",
    subjectLabel: "Măști cu filtru — Laborator",
    title: "Măști de protecție — durată de viață",
    area: "Laborator",
    recurrence: "P1Y",
    ownerIdx: 2,
    offsetDays: 55,
  });

  // --- ~40 valid, spread 6–30 months out, covering every ObligationType ---
  const valid: Omit<ObligationSeed, "offsetDays">[] = [];

  ["I. Vasile", "D. Marin", "R. Constantin", "L. Stan", "G. Dumitru", "A. Barbu"].forEach((w, i) =>
    valid.push({
      type: "TRAINING",
      subjectType: "PERSON",
      subjectLabel: `${w} — instruire`,
      title: "Instruire periodică SSM — Producție",
      area: AREAS[i % AREAS.length],
      recurrence: "P1Y",
      ownerIdx: i % 3,
    })
  );

  ["Hala 1", "Hala 2", "Hala 3", "Depozit"].forEach((h, i) =>
    valid.push({
      type: "ISCIR",
      subjectType: "ASSET",
      subjectLabel: `${h} — pod rulant`,
      title: "Pod rulant — revizie ISCIR",
      area: "Producție",
      recurrence: "P2Y",
      ownerIdx: (i + 1) % 3,
    })
  );

  ["Hala 1", "Hala 2", "Hala 3", "Depozit"].forEach((h, i) =>
    valid.push({
      type: "ELECTRICAL",
      subjectType: "ASSET",
      subjectLabel: `${h} — tablou electric`,
      title: "Verificare PRAM",
      area: "Facilities",
      recurrence: "P1Y",
      ownerIdx: (i + 2) % 3,
    })
  );

  ["Depozit", "Atelier mecanic", "Birouri"].forEach((h, i) =>
    valid.push({
      type: "FIRE_SAFETY",
      subjectType: "ASSET",
      subjectLabel: `${h} — stingătoare`,
      title: "Verificare stingătoare de incendiu",
      area: "Facilities",
      recurrence: "P1Y",
      ownerIdx: i % 3,
    })
  );

  [
    "Centuri de siguranță ×8",
    "Măști cu filtru ×10",
    "Ochelari de protecție ×20",
    "Mănuși rezistente chimic ×15",
  ].forEach((label, i) =>
    valid.push({
      type: "PPE",
      subjectType: "ASSET",
      subjectLabel: label,
      title: `${label} — durată de viață`,
      area: AREAS[i % AREAS.length],
      recurrence: "P3Y",
      ownerIdx: i % 3,
    })
  );

  ["Depozit vopsele", "Depozit uleiuri", "Stație degresare"].forEach((label, i) =>
    valid.push({
      type: "SDS_REVIEW",
      subjectType: "CHEMICAL",
      subjectLabel: label,
      title: "Revizuire FDS",
      area: "Producție",
      recurrence: "P1Y",
      ownerIdx: i % 3,
    })
  );

  ["Compresor aer", "Nacelă foarfecă", "Macara portal", "Presă hidraulică", "Ferăstrău circular"].forEach(
    (label, i) =>
      valid.push({
        type: "EQUIPMENT_INSPECTION",
        subjectType: "ASSET",
        subjectLabel: label,
        title: "Verificare tehnică periodică",
        area: "Mentenanță",
        recurrence: "P1Y",
        ownerIdx: (i + 1) % 3,
      })
  );

  ["Echipa A — lucru pe acoperiș", "Echipa C — mentenanță exterior"].forEach((label, i) =>
    valid.push({
      type: "WORK_AT_HEIGHT",
      subjectType: "PERSON",
      subjectLabel: label,
      title: "Autorizație lucru la înălțime",
      area: "Mentenanță",
      recurrence: "P1Y",
      ownerIdx: i % 3,
    })
  );

  valid.push({
    type: "ISO_AUDIT",
    subjectType: "DOCUMENT",
    subjectLabel: "Audit supraveghere ISO 45001",
    title: "Audit supraveghere ISO 45001",
    area: "Facilities",
    recurrence: "P1Y",
    ownerIdx: 0,
  });
  valid.push({
    type: "ISO_AUDIT",
    subjectType: "SITE",
    subjectLabel: "Sediu Timișoara — Hala 1",
    title: "Audit extern ISO 45001",
    area: "Facilities",
    recurrence: "P1Y",
    ownerIdx: 2,
  });

  valid.push({
    type: "AUTHORIZATION",
    subjectType: "DOCUMENT",
    subjectLabel: "Furnizor — Tehnogaz SRL",
    title: "Autorizație ISCIR furnizor — reînnoire",
    area: "Producție",
    recurrence: "P1Y",
    ownerIdx: 0,
  });
  valid.push({
    type: "AUTHORIZATION",
    subjectType: "DOCUMENT",
    subjectLabel: "Autorizație ISU — funcționare",
    title: "Autorizație de securitate la incendiu",
    area: "Facilities",
    recurrence: "P2Y",
    ownerIdx: 1,
  });
  valid.push({
    type: "AUTHORIZATION",
    subjectType: "SITE",
    subjectLabel: "Sediu Timișoara — Hala 1",
    title: "Autorizație de mediu",
    area: "Facilities",
    recurrence: "P2Y",
    ownerIdx: 0,
  });

  valid.push({
    type: "INSURANCE",
    subjectType: "DOCUMENT",
    subjectLabel: "Asigurare răspundere civilă — sediu",
    title: "Reînnoire poliță asigurare",
    area: "Facilities",
    recurrence: "P1Y",
    ownerIdx: 2,
  });

  valid.push({
    type: "CUSTOM",
    subjectType: "DOCUMENT",
    subjectLabel: "Contract mentenanță ascensor",
    title: "Reînnoire contract mentenanță ascensor",
    area: "Facilities",
    recurrence: "P1Y",
    ownerIdx: 0,
  });
  valid.push({
    type: "CUSTOM",
    subjectType: "ASSET",
    subjectLabel: "Cazan termic",
    title: "Verificare tehnică cazan termic",
    area: "Facilities",
    recurrence: "P1Y",
    ownerIdx: 1,
  });

  // Evenly spread across 6–30 months (180–900 days).
  const spread = valid.map((v, i) => ({
    ...v,
    offsetDays: Math.round(180 + (i * 720) / Math.max(1, valid.length - 1)),
  }));

  return [...seeds, ...spread];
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

/** Rebuilds the demo tenant. Called by the CLI runner below and by
 * app/api/cron/demo-reset/route.ts. */
export async function seedDemo(): Promise<void> {
  const demoEmail = process.env.DEMO_USER_EMAIL;
  if (!demoEmail) throw new Error("DEMO_USER_EMAIL is not set.");

  console.log(`Resolving demo auth user for ${demoEmail}...`);
  const demoAuthUserId = await findDemoAuthUserId(demoEmail);

  const admin = createAdminClient();

  // Best-effort storage cleanup for any previous demo tenant before we
  // cascade-delete it — otherwise every nightly reset leaves an orphaned
  // folder behind (the new tenant always gets a fresh id).
  const previous = await db.tenant.findFirst({ where: { slug: DEMO_SLUG } });
  if (previous) {
    const evidence = await db.evidence.findMany({
      where: { obligation: { tenantId: previous.id } },
      select: { storagePath: true },
    });
    if (evidence.length > 0) {
      try {
        await admin.storage.from(EVIDENCE_BUCKET).remove(evidence.map((e) => e.storagePath));
      } catch (err) {
        console.warn("Storage cleanup for previous demo tenant failed (continuing):", err);
      }
    }
    await db.tenant.delete({ where: { id: previous.id } }); // cascades
    console.log(`Deleted previous demo tenant ${previous.id}.`);
  }

  const tenant = await db.tenant.create({
    data: {
      name: "Metalica Vest SRL",
      slug: DEMO_SLUG,
      country: "RO",
      expiringSoonDays: 60,
      isDemo: true,
    },
  });
  console.log(`Created demo tenant ${tenant.id}.`);

  const site = await db.site.create({
    data: { tenantId: tenant.id, name: "Timișoara — Hala 1" },
  });

  const owners = await Promise.all(
    OWNER_SEEDS.map((o) =>
      db.user.upsert({
        where: { email: o.email },
        create: { id: randomUUID(), email: o.email, name: o.name },
        update: { name: o.name },
      })
    )
  );

  await db.membership.create({
    data: { tenantId: tenant.id, userId: demoAuthUserId, role: "VIEWER" },
  });

  const obligationSeeds = buildObligationSeeds();
  console.log(`Creating ${obligationSeeds.length} obligations...`);

  const created: { id: string; seed: ObligationSeed; validUntil: Date }[] = [];
  for (const seed of obligationSeeds) {
    const validUntil = daysFromNow(seed.offsetDays);
    const row = await db.obligation.create({
      data: {
        tenantId: tenant.id,
        siteId: site.id,
        area: seed.area,
        type: seed.type,
        subjectType: seed.subjectType,
        subjectLabel: seed.subjectLabel,
        title: seed.title,
        validUntil,
        recurrence: seed.recurrence,
        ownerId: owners[seed.ownerIdx].id,
      },
    });
    created.push({ id: row.id, seed, validUntil });
  }

  // --- Evidence: ~12 rows on the obligations most likely to be clicked
  // (the 3 overdue + 7 soon + 2 valid). First 4 get a real tiny PDF
  // uploaded to storage; the rest are metadata-only, per the brief.
  const evidenceTargets = [...created.slice(0, 10), created[10 + 0], created[10 + 5]];
  const evidenceFileNames = [
    "autorizatie-lucru-inaltime-echipa-b.pdf",
    "aviz-PSI-hala3-2025.pdf",
    "fisa-securitate-solventi.pdf",
    "certificat-ISCIR-pod-rulant.pdf",
    "buletin-PRAM-tablou-general.pdf",
    "fisa-instruire-stivuitorist.pdf",
    "certificat-conformitate-centuri.pdf",
    "aviz-PSI-hala1-2025.pdf",
    "polita-asigurare-tehnogaz.pdf",
    "certificat-masti-protectie.pdf",
    "certificat-ISCIR-hala1-pod-rulant.pdf",
    "raport-audit-ISO45001.pdf",
  ];

  console.log(`Seeding ${evidenceTargets.length} evidence rows...`);
  for (let i = 0; i < evidenceTargets.length; i++) {
    const target = evidenceTargets[i];
    const fileName = evidenceFileNames[i] ?? `document-${i}.pdf`;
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
        console.warn(`Evidence upload failed for ${fileName} (continuing, metadata only):`, err);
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
  console.log("Seeding audit history...");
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
    const fromArea = AREAS[(AREAS.indexOf(row.seed.area) + 1) % AREAS.length];
    await db.auditLog.create({
      data: {
        tenantId: tenant.id,
        actorId: owners[(row.seed.ownerIdx + 1) % owners.length].id,
        action: "obligation.updated",
        entity: "Obligation",
        entityId: row.id,
        before: { area: fromArea },
        after: { area: row.seed.area },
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
    `\nDone. Tenant "${tenant.name}" (${tenant.id}): ${created.length} obligations, ` +
      `${evidenceTargets.length} evidence rows, ${totalAudit} audit rows.`
  );
}

// Only auto-run when executed directly (`npm run db:seed:demo`), not when
// imported by the cron route.
const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  seedDemo()
    .then(() => db.$disconnect())
    .catch(async (err) => {
      console.error("Demo seed failed:", err);
      await db.$disconnect();
      process.exit(1);
    });
}
