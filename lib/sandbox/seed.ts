// The sandbox's entire world, in memory. Nothing here touches Prisma,
// Supabase or the network: /sandbox is a public, logged-out walkthrough of
// the product, so it has to render identically on a laptop with no account
// and no env vars. Mirrors the real shapes (lib/data/*, prisma/schema.prisma)
// closely enough that the sandbox pages read like the real ones, but with
// plain string dates — this whole tree round-trips through sessionStorage,
// and a Date would come back as a string anyway.
//
// This file holds the shared shapes, the date helpers, the Romanian world
// (Metalica Vest SRL) and the generic builder. The German world — used by
// both /de/sandbox and /en/sandbox — lives in seed.de.ts, which exports
// plain data, so there is no import cycle back into here.

import type { ActivityKind } from "@/lib/domain/activity";
import { fill, sandboxStrings } from "./t";
import type { Locale } from "@/lib/i18n";
import { buildDeWorld } from "./seed.de";

export type SandboxRole = "ADMIN" | "MANAGER" | "VIEWER";

export const OBLIGATION_TYPES = [
  "TRAINING",
  "PPE",
  "EQUIPMENT_INSPECTION",
  "ISCIR",
  "FIRE_SAFETY",
  "ELECTRICAL",
  "SDS_REVIEW",
  "ISO_AUDIT",
  "WORK_AT_HEIGHT",
  "AUTHORIZATION",
  "INSURANCE",
  "CUSTOM",
] as const;
export type SandboxObligationType = (typeof OBLIGATION_TYPES)[number];

export const SUBJECT_TYPES = ["PERSON", "ASSET", "SITE", "CHEMICAL", "DOCUMENT"] as const;
export type SandboxSubjectType = (typeof SUBJECT_TYPES)[number];

export interface SandboxSite {
  id: string;
  name: string;
}

export interface SandboxMember {
  id: string;
  name: string;
  email: string;
  role: SandboxRole;
  /** Invited in this session, not signed in yet — the team page's badge. */
  pending?: boolean;
}

export interface SandboxEvidence {
  id: string;
  fileName: string;
  uploadedAt: string; // ISO date
  sha256: string;
  /** Set once the visitor has run the simulated certificate read on it. */
  extractedFields?: {
    validUntil?: string;
    issuedOn?: string;
    issuer?: string;
    reference?: string;
    confidence: "high" | "medium" | "low";
  };
}

export interface SandboxDocument {
  id: string;
  title: string;
  legalBasis: string;
  createdAt: string;
  body: string;
  /** Title of the review obligation this document spawned, if it was tracked. */
  reviewTitle?: string;
  reviewDue?: string;
}

export interface SandboxAuditEntry {
  id: string;
  createdAt: string; // ISO date-time, minutes precision
  actor: string;
  summary: string;
  /** Which icon the activity feed shows. Absent on seeded rows → "other". */
  kind?: ActivityKind;
  /** Set when this entry handed the obligation to someone: the bell's "assigned to you". */
  assignedTo?: string;
}

export interface SandboxAlertEntry {
  id: string;
  sentAt: string;
  type: "T60" | "T30" | "T7" | "OVERDUE";
  sentTo: string;
}

export interface SandboxObligation {
  id: string;
  type: SandboxObligationType;
  subjectType: SandboxSubjectType;
  title: string;
  subjectLabel: string;
  area: string | null;
  siteId: string | null;
  ownerId: string | null;
  issuedOn: string | null;
  validFrom: string | null;
  validUntil: string;
  recurrence: string | null;
  legalBasis: string | null;
  /** Set only on rows the register builder created, so re-running the intake
   *  can diff against them (lib/catalogue/diff.ts) instead of duplicating. */
  catalogueId: string | null;
  evidence: SandboxEvidence[];
  documents: SandboxDocument[];
  audit: SandboxAuditEntry[];
  alerts: SandboxAlertEntry[];
}

export interface SandboxTenant {
  name: string;
  /** Drives the document templates and the register builder's catalogue. */
  country: "RO" | "DE";
  expiringSoonDays: number;
  alertsEnabled: boolean;
  alertRecipient: string;
}

export interface SandboxState {
  /** Bumped whenever the seed shape changes, so a stale session reseeds. */
  version: number;
  seededOn: string;
  /** Which sandbox wrote this state — a stored RO state must never be handed
   *  to /de/sandbox, even if the storage key somehow matched. */
  locale: Locale;
  tenant: SandboxTenant;
  role: SandboxRole;
  sites: SandboxSite[];
  members: SandboxMember[];
  obligations: SandboxObligation[];
  /** Answers from the register builder, once it has been run. */
  intakeAnswers: Record<string, unknown> | null;
  /** When the notifications list was last opened in this session (ISO). */
  notifSeenAt: string | null;
}

/** Bumped whenever the seed shape changes, so a stale session reseeds.
 *  2: the seed became locale-aware (RO + DE/EN worlds).
 *  4: team invites, the bell (assignments + seen time). */
export const SANDBOX_VERSION = 4;

// --- date helpers ----------------------------------------------------------

export function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Today (UTC) shifted by whole days — the seed is written relative to "now"
 *  so the traffic light is always alive, whatever day someone opens it. */
export function dayOffset(days: number, from: Date = new Date()): string {
  const base = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  return isoDay(new Date(base + days * 86_400_000));
}

function stamp(days: number, hhmm: string, from?: Date): string {
  return `${dayOffset(days, from)} ${hhmm}`;
}

// --- the fictional company -------------------------------------------------

const RO_SITES: SandboxSite[] = [
  { id: "site-tm", name: "Hala Timișoara" },
  { id: "site-ar", name: "Depozit Arad" },
];

const RO_MEMBERS: SandboxMember[] = [
  { id: "m-pop", name: "Andrei Pop", email: "andrei.pop@metalicavest.ro", role: "ADMIN" },
  { id: "m-mun", name: "Elena Munteanu", email: "elena.munteanu@metalicavest.ro", role: "MANAGER" },
  { id: "m-san", name: "Victor Sandu", email: "victor.sandu@metalicavest.ro", role: "MANAGER" },
  { id: "m-rad", name: "Ioana Radu", email: "ioana.radu@metalicavest.ro", role: "VIEWER" },
];

// Each row: offset of validUntil from today. Negative = overdue, 0..60 =
// expiring soon (tenant threshold is 60), above = valid. The spread is
// deliberate: a visitor should land on a register that has something red,
// a healthy amber band, and a long green tail.
export interface SeedRow {
  id: string;
  type: SandboxObligationType;
  subjectType: SandboxSubjectType;
  title: string;
  subjectLabel: string;
  area: string;
  siteId: string;
  ownerId: string | null;
  until: number;
  recurrence: string | null;
  legalBasis: string;
  /** Validity window length in days, for issuedOn/validFrom. */
  window?: number;
}

const RO_ROWS: SeedRow[] = [
  // --- restante (roșu) ---
  {
    id: "ob-01",
    type: "TRAINING",
    subjectType: "PERSON",
    title: "Instruire periodică SSM — Sudură",
    subjectLabel: "Echipa sudură (8 persoane)",
    area: "Producție",
    siteId: "site-tm",
    ownerId: "m-mun",
    until: -23,
    recurrence: "P6M",
    legalBasis: "HG 1425/2006 art. 95–100",
    window: 182,
  },
  {
    id: "ob-02",
    type: "ISCIR",
    subjectType: "ASSET",
    title: "Verificare tehnică periodică — Pod rulant 5t",
    subjectLabel: "Pod rulant PR-02 / nr. ISCIR 44912",
    area: "Mentenanță",
    siteId: "site-tm",
    ownerId: "m-san",
    until: -9,
    recurrence: "P1Y",
    legalBasis: "PT R1-2010; Legea 64/2008",
    window: 365,
  },
  {
    id: "ob-03",
    type: "SDS_REVIEW",
    subjectType: "CHEMICAL",
    title: "Revizuire fișă cu date de securitate — Diluant nitro",
    subjectLabel: "Diluant nitro D401",
    area: "Laborator",
    siteId: "site-tm",
    ownerId: null,
    until: -4,
    recurrence: "P1Y",
    legalBasis: "Regulament (CE) 1907/2006 (REACH) art. 31",
    window: 365,
  },
  {
    id: "ob-04",
    type: "PPE",
    subjectType: "ASSET",
    title: "Verificare centuri de siguranță — lot A",
    subjectLabel: "6 × centură complexă",
    area: "Depozit",
    siteId: "site-ar",
    ownerId: "m-san",
    until: -2,
    recurrence: "P1Y",
    legalBasis: "HG 1048/2006 art. 13",
    window: 365,
  },

  // --- expiră curând (ambru) ---
  {
    id: "ob-05",
    type: "FIRE_SAFETY",
    subjectType: "ASSET",
    title: "Verificare stingătoare P6 — Hala 1",
    subjectLabel: "24 × stingător pulbere P6",
    area: "PSI",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 6,
    recurrence: "P6M",
    legalBasis: "Legea 307/2006; OMAI 138/2015",
    window: 182,
  },
  {
    id: "ob-06",
    type: "TRAINING",
    subjectType: "PERSON",
    title: "Instruire periodică SSM — Depozit",
    subjectLabel: "Echipa depozit (11 persoane)",
    area: "Depozit",
    siteId: "site-ar",
    ownerId: "m-mun",
    until: 14,
    recurrence: "P6M",
    legalBasis: "HG 1425/2006 art. 95–100",
    window: 182,
  },
  {
    id: "ob-07",
    type: "AUTHORIZATION",
    subjectType: "PERSON",
    title: "Autorizare stivuitorist",
    subjectLabel: "Marius Ilie",
    area: "Depozit",
    siteId: "site-ar",
    ownerId: "m-mun",
    until: 21,
    recurrence: "P2Y",
    legalBasis: "PT R1-2010 anexa 1; Legea 64/2008",
    window: 730,
  },
  {
    id: "ob-08",
    type: "ELECTRICAL",
    subjectType: "SITE",
    title: "Verificare PRAM — instalație de legare la pământ",
    subjectLabel: "Hala 1 — tablou general",
    area: "Mentenanță",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 29,
    recurrence: "P1Y",
    legalBasis: "I7-2011; HG 1146/2006",
    window: 365,
  },
  {
    id: "ob-09",
    type: "WORK_AT_HEIGHT",
    subjectType: "PERSON",
    title: "Autorizare lucru la înălțime",
    subjectLabel: "Echipa mentenanță (4 persoane)",
    area: "Mentenanță",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 38,
    recurrence: "P1Y",
    legalBasis: "HG 1146/2006 anexa 1 pct. 3",
    window: 365,
  },
  {
    id: "ob-10",
    type: "EQUIPMENT_INSPECTION",
    subjectType: "ASSET",
    title: "Verificare periodică — Presă hidraulică 100t",
    subjectLabel: "Presă PH-07",
    area: "Producție",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 47,
    recurrence: "P1Y",
    legalBasis: "HG 1146/2006 art. 5",
    window: 365,
  },
  {
    id: "ob-11",
    type: "INSURANCE",
    subjectType: "SITE",
    title: "Asigurare de răspundere civilă — exploatare",
    subjectLabel: "Metalica Vest SRL",
    area: "Administrativ",
    siteId: "site-tm",
    ownerId: "m-pop",
    until: 55,
    recurrence: "P1Y",
    legalBasis: "Contract RCA-EXP/2025",
    window: 365,
  },
  {
    id: "ob-12",
    type: "SDS_REVIEW",
    subjectType: "CHEMICAL",
    title: "Revizuire fișă cu date de securitate — Ulei hidraulic",
    subjectLabel: "Ulei hidraulic H46",
    area: "Mentenanță",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 59,
    recurrence: "P1Y",
    legalBasis: "Regulament (CE) 1907/2006 (REACH) art. 31",
    window: 365,
  },

  // --- valabile (verde) ---
  {
    id: "ob-13",
    type: "TRAINING",
    subjectType: "PERSON",
    title: "Instruire introductiv-generală SSM",
    subjectLabel: "Personal nou angajat — T4",
    area: "SSM",
    siteId: "site-tm",
    ownerId: "m-mun",
    until: 88,
    recurrence: null,
    legalBasis: "Legea 319/2006 art. 20; HG 1425/2006 art. 82–86",
    window: 90,
  },
  {
    id: "ob-14",
    type: "ISCIR",
    subjectType: "ASSET",
    title: "Verificare tehnică periodică — Recipient sub presiune",
    subjectLabel: "Rezervor aer comprimat RA-01",
    area: "Mentenanță",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 102,
    recurrence: "P1Y",
    legalBasis: "PT C4-2010; Legea 64/2008",
    window: 365,
  },
  {
    id: "ob-15",
    type: "PPE",
    subjectType: "PERSON",
    title: "Distribuire și verificare EIP — Producție",
    subjectLabel: "Echipa producție (23 persoane)",
    area: "Producție",
    siteId: "site-tm",
    ownerId: "m-mun",
    until: 118,
    recurrence: "P1Y",
    legalBasis: "HG 1048/2006 art. 4",
    window: 365,
  },
  {
    id: "ob-16",
    type: "FIRE_SAFETY",
    subjectType: "SITE",
    title: "Verificare hidranți interiori",
    subjectLabel: "Hala 1 — 6 hidranți",
    area: "PSI",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 131,
    recurrence: "P6M",
    legalBasis: "Legea 307/2006; NP 086-05",
    window: 182,
  },
  {
    id: "ob-17",
    type: "ISO_AUDIT",
    subjectType: "DOCUMENT",
    title: "Audit de supraveghere ISO 45001",
    subjectLabel: "Certificat 45001-RO-2211",
    area: "Administrativ",
    siteId: "site-tm",
    ownerId: "m-pop",
    until: 147,
    recurrence: "P1Y",
    legalBasis: "ISO 45001:2018 cl. 9.2",
    window: 365,
  },
  {
    id: "ob-18",
    type: "AUTHORIZATION",
    subjectType: "PERSON",
    title: "Autorizare electrician — grad III",
    subjectLabel: "Dan Ciobanu",
    area: "Mentenanță",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 159,
    recurrence: "P2Y",
    legalBasis: "Ordin ANRE 11/2013",
    window: 730,
  },
  {
    id: "ob-19",
    type: "EQUIPMENT_INSPECTION",
    subjectType: "ASSET",
    title: "Verificare periodică — Polizor de banc",
    subjectLabel: "Polizor PB-03",
    area: "Producție",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 173,
    recurrence: "P1Y",
    legalBasis: "HG 1146/2006 art. 5",
    window: 365,
  },
  {
    id: "ob-20",
    type: "TRAINING",
    subjectType: "PERSON",
    title: "Instruire periodică SSM — Administrativ",
    subjectLabel: "Personal administrativ (9 persoane)",
    area: "Administrativ",
    siteId: "site-tm",
    ownerId: "m-mun",
    until: 186,
    recurrence: "P1Y",
    legalBasis: "HG 1425/2006 art. 95–100",
    window: 365,
  },
  {
    id: "ob-21",
    type: "ELECTRICAL",
    subjectType: "SITE",
    title: "Verificare instalație de paratrăsnet",
    subjectLabel: "Depozit Arad — IPT",
    area: "Mentenanță",
    siteId: "site-ar",
    ownerId: "m-san",
    until: 204,
    recurrence: "P2Y",
    legalBasis: "I7-2011 cap. 6",
    window: 730,
  },
  {
    id: "ob-22",
    type: "PPE",
    subjectType: "ASSET",
    title: "Verificare măști cu filtru",
    subjectLabel: "12 × semimască A2P3",
    area: "Laborator",
    siteId: "site-tm",
    ownerId: "m-mun",
    until: 219,
    recurrence: "P1Y",
    legalBasis: "HG 1048/2006 art. 13",
    window: 365,
  },
  {
    id: "ob-23",
    type: "ISCIR",
    subjectType: "ASSET",
    title: "Verificare tehnică periodică — Stivuitor 2.5t",
    subjectLabel: "Stivuitor ST-04 / nr. ISCIR 51330",
    area: "Depozit",
    siteId: "site-ar",
    ownerId: "m-san",
    until: 236,
    recurrence: "P1Y",
    legalBasis: "PT R1-2010; Legea 64/2008",
    window: 365,
  },
  {
    id: "ob-24",
    type: "SDS_REVIEW",
    subjectType: "CHEMICAL",
    title: "Revizuire fișă cu date de securitate — Acetonă",
    subjectLabel: "Acetonă tehnică",
    area: "Laborator",
    siteId: "site-tm",
    ownerId: "m-pop",
    until: 251,
    recurrence: "P1Y",
    legalBasis: "Regulament (CE) 1907/2006 (REACH) art. 31",
    window: 365,
  },
  {
    id: "ob-25",
    type: "FIRE_SAFETY",
    subjectType: "PERSON",
    title: "Instruire PSI periodică",
    subjectLabel: "Întreg personalul (43 persoane)",
    area: "PSI",
    siteId: "site-tm",
    ownerId: "m-mun",
    until: 268,
    recurrence: "P1Y",
    legalBasis: "Legea 307/2006 art. 19; OMAI 712/2005",
    window: 365,
  },
  {
    id: "ob-26",
    type: "CUSTOM",
    subjectType: "DOCUMENT",
    title: "Revizuire plan de prevenire și protecție",
    subjectLabel: "PPP 2026",
    area: "SSM",
    siteId: "site-tm",
    ownerId: "m-pop",
    until: 284,
    recurrence: "P1Y",
    legalBasis: "HG 1425/2006 art. 15 alin. 1 pct. 2",
    window: 365,
  },
  {
    id: "ob-27",
    type: "EQUIPMENT_INSPECTION",
    subjectType: "ASSET",
    title: "Verificare periodică — Compresor cu șurub",
    subjectLabel: "Compresor CS-01",
    area: "Mentenanță",
    siteId: "site-tm",
    ownerId: "m-san",
    until: 301,
    recurrence: "P1Y",
    legalBasis: "HG 1146/2006 art. 5",
    window: 365,
  },
  {
    id: "ob-28",
    type: "ISO_AUDIT",
    subjectType: "DOCUMENT",
    title: "Audit intern SSM",
    subjectLabel: "Program audit intern 2026",
    area: "SSM",
    siteId: "site-tm",
    ownerId: "m-pop",
    until: 332,
    recurrence: "P1Y",
    legalBasis: "ISO 45001:2018 cl. 9.2.2",
    window: 365,
  },
];

// A handful of rows carry evidence, generated documents, audit trail and
// alert history, so those sections aren't all empty on first look. Keyed by
// obligation id; everything else gets an empty array.
export interface SeedExtras {
  evidence?: { fileName: string; uploadedDaysAgo: number; sha256: string }[];
  documents?: { title: string; legalBasis: string; createdDaysAgo: number; body: string }[];
  audit?: { daysAgo: number; hhmm: string; actor: string; summary: string }[];
  alerts?: { daysAgo: number; hhmm: string; type: SandboxAlertEntry["type"]; sentTo: string }[];
}

/** One fictional company, ready for buildWorld(). */
export interface SandboxWorld {
  /** Which sandbox this world is the seed for. */
  locale: Locale;
  tenant: SandboxTenant;
  sites: SandboxSite[];
  members: SandboxMember[];
  rows: SeedRow[];
  extras: Record<string, SeedExtras>;
}

const RO_EXTRAS: Record<string, SeedExtras> = {
  "ob-01": {
    evidence: [
      { fileName: "fisa-instruire-sudura-2025-05.pdf", uploadedDaysAgo: 205, sha256: "9f2c41ab77e0d3b5c1a8" },
    ],
    audit: [
      { daysAgo: 205, hhmm: "09:14", actor: "Elena Munteanu", summary: "a creat obligația" },
      { daysAgo: 205, hhmm: "09:16", actor: "Elena Munteanu", summary: "a încărcat o dovadă" },
      { daysAgo: 23, hhmm: "06:00", actor: "system", summary: "a marcat obligația ca restantă" },
    ],
    alerts: [
      { daysAgo: 83, hhmm: "06:00", type: "T60", sentTo: "elena.munteanu@metalicavest.ro" },
      { daysAgo: 53, hhmm: "06:00", type: "T30", sentTo: "elena.munteanu@metalicavest.ro" },
      { daysAgo: 30, hhmm: "06:00", type: "T7", sentTo: "elena.munteanu@metalicavest.ro" },
      { daysAgo: 23, hhmm: "06:00", type: "OVERDUE", sentTo: "andrei.pop@metalicavest.ro" },
    ],
  },
  "ob-02": {
    evidence: [
      { fileName: "proces-verbal-iscir-PR-02.pdf", uploadedDaysAgo: 374, sha256: "4b81de99c0271f6a53ed" },
    ],
    audit: [
      { daysAgo: 374, hhmm: "11:40", actor: "Victor Sandu", summary: "a creat obligația" },
      { daysAgo: 374, hhmm: "11:43", actor: "Victor Sandu", summary: "a încărcat o dovadă" },
      { daysAgo: 9, hhmm: "06:00", actor: "system", summary: "a marcat obligația ca restantă" },
    ],
    alerts: [
      { daysAgo: 69, hhmm: "06:00", type: "T60", sentTo: "victor.sandu@metalicavest.ro" },
      { daysAgo: 39, hhmm: "06:00", type: "T30", sentTo: "victor.sandu@metalicavest.ro" },
      { daysAgo: 16, hhmm: "06:00", type: "T7", sentTo: "victor.sandu@metalicavest.ro" },
      { daysAgo: 9, hhmm: "06:00", type: "OVERDUE", sentTo: "andrei.pop@metalicavest.ro" },
    ],
  },
  "ob-03": {
    audit: [{ daysAgo: 369, hhmm: "15:02", actor: "Andrei Pop", summary: "a creat obligația" }],
    alerts: [
      { daysAgo: 64, hhmm: "06:00", type: "T60", sentTo: "ssm@metalicavest.ro" },
      { daysAgo: 34, hhmm: "06:00", type: "T30", sentTo: "ssm@metalicavest.ro" },
      { daysAgo: 4, hhmm: "06:00", type: "OVERDUE", sentTo: "ssm@metalicavest.ro" },
    ],
  },
  "ob-05": {
    evidence: [
      { fileName: "raport-verificare-stingatoare.pdf", uploadedDaysAgo: 176, sha256: "a07fe3b4116d9c82ef45" },
    ],
    audit: [
      { daysAgo: 176, hhmm: "08:25", actor: "Victor Sandu", summary: "a creat obligația" },
      { daysAgo: 176, hhmm: "08:31", actor: "Victor Sandu", summary: "a încărcat o dovadă" },
    ],
    alerts: [{ daysAgo: 54, hhmm: "06:00", type: "T60", sentTo: "victor.sandu@metalicavest.ro" }],
  },
  "ob-07": {
    evidence: [
      { fileName: "autorizatie-stivuitorist-ilie.pdf", uploadedDaysAgo: 709, sha256: "c3920aa4dd71be05f8c6" },
    ],
    audit: [
      { daysAgo: 709, hhmm: "13:07", actor: "Elena Munteanu", summary: "a creat obligația" },
      { daysAgo: 709, hhmm: "13:09", actor: "Elena Munteanu", summary: "a încărcat o dovadă" },
    ],
    alerts: [{ daysAgo: 39, hhmm: "06:00", type: "T60", sentTo: "elena.munteanu@metalicavest.ro" }],
  },
  "ob-08": {
    evidence: [
      { fileName: "buletin-pram-hala1.pdf", uploadedDaysAgo: 336, sha256: "5e14cc7fa9038d2b61ba" },
    ],
    audit: [
      { daysAgo: 336, hhmm: "10:12", actor: "Victor Sandu", summary: "a creat obligația" },
      { daysAgo: 336, hhmm: "10:18", actor: "Victor Sandu", summary: "a încărcat o dovadă" },
      { daysAgo: 31, hhmm: "06:00", actor: "system", summary: "a trimis o alertă de reamintire" },
    ],
    alerts: [{ daysAgo: 31, hhmm: "06:00", type: "T60", sentTo: "victor.sandu@metalicavest.ro" }],
  },
  "ob-13": {
    audit: [{ daysAgo: 2, hhmm: "14:48", actor: "Elena Munteanu", summary: "a creat obligația" }],
  },
  "ob-15": {
    evidence: [
      { fileName: "fisa-distribuire-eip-productie.pdf", uploadedDaysAgo: 247, sha256: "7a66b1ce4f20d99e3c17" },
    ],
    documents: [
      {
        title: "Instrucțiune proprie SSM — purtarea echipamentului individual de protecție",
        legalBasis: "HG 1048/2006 art. 4",
        createdDaysAgo: 61,
        body: `# Instrucțiune proprie SSM — purtarea echipamentului individual de protecție

**Zonă:** Producție · **Temei legal:** HG 1048/2006 art. 4
**Revizuire:** anual

## 1. Scop
Stabilește regulile de purtare, verificare și înlocuire a echipamentului
individual de protecție (EIP) în zona de producție.

## 2. Domeniu de aplicare
Întreg personalul care accesează hala de producție, inclusiv vizitatorii și
personalul firmelor terțe.

## 3. EIP obligatoriu
- Încălțăminte de protecție cu bombeu metalic (S3)
- Ochelari de protecție
- Antifoane (zonele marcate > 85 dB)
- Mănuși de protecție mecanică, la manipulare
- Vizieră și mască de sudură, la operații de sudare

## 4. Obligațiile lucrătorului
Verifică EIP înainte de fiecare utilizare. Orice defect se raportează imediat
conducătorului locului de muncă, iar echipamentul defect se scoate din uz.

## 5. Verificare și înlocuire
Conducătorul locului de muncă verifică lunar starea EIP. Înlocuirea se face la
expirarea duratei de utilizare declarate de producător sau la constatarea
oricărei deteriorări.

---
*Ciornă generată de GED. Verifică și adaptează înainte de aprobare.*`,
      },
    ],
    audit: [
      { daysAgo: 247, hhmm: "09:03", actor: "Elena Munteanu", summary: "a creat obligația" },
      { daysAgo: 247, hhmm: "09:07", actor: "Elena Munteanu", summary: "a încărcat o dovadă" },
      { daysAgo: 61, hhmm: "16:22", actor: "Andrei Pop", summary: "a generat un document" },
    ],
  },
  "ob-17": {
    evidence: [
      { fileName: "certificat-iso-45001.pdf", uploadedDaysAgo: 218, sha256: "d842f07bb3159ace62d0" },
      { fileName: "raport-audit-supraveghere.pdf", uploadedDaysAgo: 218, sha256: "11c5e9407af6b2d83e91" },
    ],
    audit: [
      { daysAgo: 218, hhmm: "12:30", actor: "Andrei Pop", summary: "a creat obligația" },
      { daysAgo: 218, hhmm: "12:35", actor: "Andrei Pop", summary: "a încărcat o dovadă" },
      { daysAgo: 218, hhmm: "12:36", actor: "Andrei Pop", summary: "a încărcat o dovadă" },
    ],
  },
  "ob-23": {
    evidence: [
      { fileName: "proces-verbal-iscir-ST-04.pdf", uploadedDaysAgo: 129, sha256: "6fb3a2dd9014e75c8b23" },
    ],
    audit: [
      { daysAgo: 129, hhmm: "07:55", actor: "Victor Sandu", summary: "a creat obligația" },
      { daysAgo: 129, hhmm: "07:58", actor: "Victor Sandu", summary: "a încărcat o dovadă" },
      { daysAgo: 129, hhmm: "08:02", actor: "Victor Sandu", summary: "a reînnoit obligația" },
    ],
  },
  "ob-25": {
    audit: [
      { daysAgo: 97, hhmm: "11:11", actor: "Elena Munteanu", summary: "a creat obligația" },
      { daysAgo: 96, hhmm: "09:40", actor: "Andrei Pop", summary: "a modificat responsabilul" },
    ],
  },
};

export const RO_WORLD: SandboxWorld = {
  locale: "ro",
  tenant: {
    name: "Metalica Vest SRL",
    country: "RO",
    expiringSoonDays: 60,
    alertsEnabled: true,
    alertRecipient: "ssm@metalicavest.ro",
  },
  sites: RO_SITES,
  members: RO_MEMBERS,
  rows: RO_ROWS,
  extras: RO_EXTRAS,
};

/** Turns one world's rows into live state, with every date relative to `now`. */
export function buildWorld(world: SandboxWorld, now: Date = new Date()): SandboxState {
  const obligations: SandboxObligation[] = world.rows.map((r) => {
    const extras = world.extras[r.id] ?? {};
    const validUntil = dayOffset(r.until, now);
    const validFrom = r.window ? dayOffset(r.until - r.window, now) : null;

    return {
      id: r.id,
      type: r.type,
      subjectType: r.subjectType,
      title: r.title,
      subjectLabel: r.subjectLabel,
      area: r.area,
      siteId: r.siteId,
      ownerId: r.ownerId,
      issuedOn: validFrom,
      validFrom,
      validUntil,
      recurrence: r.recurrence,
      legalBasis: r.legalBasis,
      // The seeded register is hand-written, not catalogue-derived, so the
      // builder's first run proposes a full register and the visitor sees the
      // whole feature rather than an "already covered" dead end. That holds
      // for the German world too, even though its titles and legal bases are
      // aligned with lib/catalogue/obligations-de.ts.
      catalogueId: null,
      evidence: (extras.evidence ?? []).map((e, i) => ({
        id: `${r.id}-ev-${i + 1}`,
        fileName: e.fileName,
        uploadedAt: dayOffset(-e.uploadedDaysAgo, now),
        sha256: e.sha256,
      })),
      documents: (extras.documents ?? []).map((d, i) => ({
        id: `${r.id}-doc-${i + 1}`,
        title: d.title,
        legalBasis: d.legalBasis,
        createdAt: dayOffset(-d.createdDaysAgo, now),
        body: d.body,
      })),
      audit: (extras.audit ?? []).map((a, i) => ({
        id: `${r.id}-au-${i + 1}`,
        createdAt: stamp(-a.daysAgo, a.hhmm, now),
        actor: a.actor,
        summary: a.summary,
      })),
      alerts: (extras.alerts ?? []).map((a, i) => ({
        id: `${r.id}-al-${i + 1}`,
        sentAt: stamp(-a.daysAgo, a.hhmm, now),
        type: a.type,
        sentTo: a.sentTo,
      })),
    };
  });

  // One recent hand-over, so the bell has an "assigned to you" to show when
  // the visitor switches to the manager role: the admin gave the first
  // manager something two days ago.
  const admin = world.members.find((m) => m.role === "ADMIN");
  const manager = world.members.find((m) => m.role === "MANAGER");
  const handedOver = manager
    ? obligations.find((o) => o.ownerId === manager.id && o.validUntil > dayOffset(0, now))
    : undefined;
  if (admin && manager && handedOver) {
    handedOver.audit.push({
      id: `${handedOver.id}-au-assigned`,
      createdAt: stamp(-2, "10:24", now),
      actor: admin.name,
      summary: fill(sandboxStrings(world.locale).audit.assigned, { name: manager.name }),
      kind: "updated",
      assignedTo: manager.id,
    });
  }

  return {
    version: SANDBOX_VERSION,
    seededOn: isoDay(now),
    locale: world.locale,
    tenant: world.tenant,
    role: "ADMIN",
    sites: world.sites,
    members: world.members,
    obligations,
    // Null, not pre-answered: the register builder is one of the things worth
    // trying, and it only shows its ten questions on a first run.
    intakeAnswers: null,
    notifSeenAt: null,
  };
}

/**
 * The seed for one sandbox. RO gets the Romanian company; DE and EN share the
 * same German company — GED has no US/UK legal catalogue, and an English
 * sandbox built on invented American law would be a lie — with only the
 * human-readable text translated.
 */
export function buildSeed(locale: Locale, now: Date = new Date()): SandboxState {
  return buildWorld(locale === "ro" ? RO_WORLD : buildDeWorld(locale), now);
}
