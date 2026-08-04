// Builds (or rebuilds) the public RO demo tenant — Metalica Vest SRL.
// Run via `npm run db:seed:demo` (tsx, loads .env). Also invoked by
// app/api/cron/demo-reset/route.ts nightly. See prisma/seed-shared.ts for
// the mechanics this is a thin config on top of.

import { pathToFileURL } from "node:url";
import { db } from "../lib/db";
import { OBLIGATIONS_RO } from "../lib/catalogue/obligations-ro";
import type { IntakeAnswers } from "../lib/catalogue/types";
import { seedDemoTenant, type DemoOwnerSeed } from "./seed-shared";

// Metalica Vest's answers to the ten questions — the exact profile the
// landing page describes: a medium metal manufacturer with cranes,
// forklifts, chemicals, work at height.
const METALICA_ANSWERS: IntakeAnswers = {
  country: "RO",
  industry: "manufacturing_metal",
  headcount: 80,
  sites: 1,
  has_lifting_equipment: true,
  lifting_types: ["overhead_crane", "forklift"],
  has_pressure_vessels: false,
  has_chemicals: true,
  has_work_at_height: true,
  has_electrical_installations: true,
};

const OWNER_SEEDS: DemoOwnerSeed[] = [
  { email: "a.munteanu@metalicavest.ro", name: "A. Munteanu", role: "EHS Manager" },
  { email: "v.pop@metalicavest.ro", name: "V. Pop", role: "Maintenance Lead" },
  { email: "c.ionescu@metalicavest.ro", name: "C. Ionescu", role: "HR" },
];

export async function seedDemo(): Promise<void> {
  await seedDemoTenant({
    slug: "demo",
    companyName: "Metalica Vest SRL",
    siteName: "Timișoara — Hala 1",
    country: "RO",
    areas: ["Producție", "Mentenanță", "Logistică", "Facilities", "Laborator"],
    owners: OWNER_SEEDS,
    intakeAnswers: METALICA_ANSWERS,
    catalogue: OBLIGATIONS_RO,
    badlyOverdueCatalogueId: "RO-070", // Autorizare lucru la înălțime
    demoUserEmailEnvVar: "DEMO_USER_EMAIL",
  });
}

// Only auto-run when executed directly (`npm run db:seed:demo`), not when
// imported by the cron route. Compared via pathToFileURL, not a hand-built
// "file://" string — the naive comparison silently never matches on
// Windows (backslashes, drive-letter triple-slash), so this would run zero
// times without ever raising an error.
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  seedDemo()
    .then(() => db.$disconnect())
    .catch(async (err) => {
      console.error("Demo seed failed:", err);
      await db.$disconnect();
      process.exit(1);
    });
}
