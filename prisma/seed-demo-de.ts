// Builds (or rebuilds) the public DE demo tenant — Müller Metalltechnik
// GmbH. Run via `npm run db:seed:demo:de` (tsx, loads .env). Also invoked
// by app/api/cron/demo-reset/route.ts nightly. See prisma/seed-shared.ts
// for the mechanics this is a thin config on top of.

import { pathToFileURL } from "node:url";
import { db } from "../lib/db";
import { OBLIGATIONS_DE } from "../lib/catalogue/obligations-de";
import type { IntakeAnswers } from "../lib/catalogue/types";
import { seedDemoTenant, type DemoOwnerSeed } from "./seed-shared";

// Müller Metalltechnik's answers — a metal manufacturer comparable to
// Metalica Vest, so the RO/DE demos tell the same story in each market.
// has_pressure_vessels is on (unlike the RO demo) so the DE register
// covers as much of the (smaller) DE catalogue as realistically applies.
const MUELLER_ANSWERS: IntakeAnswers = {
  country: "DE",
  industry: "manufacturing_metal",
  headcount: 80,
  sites: 1,
  has_lifting_equipment: true,
  lifting_types: ["overhead_crane", "forklift"],
  has_pressure_vessels: true,
  has_chemicals: true,
  has_work_at_height: true,
  has_electrical_installations: true,
};

const OWNER_SEEDS: DemoOwnerSeed[] = [
  { email: "s.hoffmann@muellermetall.de", name: "S. Hoffmann", role: "Fachkraft für Arbeitssicherheit" },
  { email: "t.becker@muellermetall.de", name: "T. Becker", role: "Instandhaltung" },
  { email: "m.wagner@muellermetall.de", name: "M. Wagner", role: "Geschäftsführung" },
];

export async function seedDemoDe(): Promise<void> {
  await seedDemoTenant({
    slug: "demo-de",
    companyName: "Müller Metalltechnik GmbH",
    siteName: "Standort Nürnberg",
    country: "DE",
    areas: ["Fertigung", "Instandhaltung", "Lager", "Verwaltung"],
    owners: OWNER_SEEDS,
    intakeAnswers: MUELLER_ANSWERS,
    catalogue: OBLIGATIONS_DE,
    badlyOverdueCatalogueId: "DE-070", // Prüfung PSA gegen Absturz
    demoUserEmailEnvVar: "DEMO_DE_USER_EMAIL",
  });
}

// Only auto-run when executed directly, not when imported by the cron
// route. See prisma/seed-demo.ts for why pathToFileURL, not a hand-built
// "file://" string, is required here (Windows path separators).
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  seedDemoDe()
    .then(() => db.$disconnect())
    .catch(async (err) => {
      console.error("DE demo seed failed:", err);
      await db.$disconnect();
      process.exit(1);
    });
}
