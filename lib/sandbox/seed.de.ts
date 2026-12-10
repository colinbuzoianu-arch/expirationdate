// The German sandbox world: Metallbau Weber GmbH, a fictional metal
// fabrication SME near Augsburg. Used by BOTH /de/sandbox and /en/sandbox —
// GED has no US/UK legal catalogue, so an English sandbox has to show a
// company under a body of law GED actually covers. The English variant
// therefore translates only the human-readable text (titles, subject
// labels, areas, audit summaries, document bodies); German proper nouns
// (site names, people, the insurer's policy number) and every legal
// reference stay exactly as they are.
//
// Legal references follow lib/catalogue/obligations-de.ts wherever an entry
// matches, so the seeded register and the register builder agree on how a
// German obligation is cited. Do not invent DGUV numbers or paragraph
// numbers here; copy them from the catalogue.
//
// No health or medical content, by design: the catalogue's
// arbeitsmedizinische Vorsorge entries are deliberately NOT seeded. GED
// stores dates and evidence, never health detail (see CLAUDE.md).

import type { Locale } from "@/lib/i18n";
import type {
  SandboxAlertEntry,
  SandboxMember,
  SandboxSite,
  SandboxWorld,
  SeedExtras,
  SeedRow,
} from "./seed";

/** The two human languages this world renders in. */
type DeLocale = "de" | "en";

function lang(locale: Locale): DeLocale {
  return locale === "de" ? "de" : "en";
}

const SITES: SandboxSite[] = [
  { id: "site-aug", name: "Werk Augsburg" },
  { id: "site-ger", name: "Lager Gersthofen" },
];

const MEMBERS: SandboxMember[] = [
  { id: "m-weber", name: "Thomas Weber", email: "thomas.weber@metallbau-weber.de", role: "ADMIN" },
  { id: "m-brandt", name: "Katrin Brandt", email: "katrin.brandt@metallbau-weber.de", role: "MANAGER" },
  { id: "m-kessler", name: "Jürgen Keßler", email: "juergen.kessler@metallbau-weber.de", role: "MANAGER" },
  { id: "m-ritter", name: "Daniel Ritter", email: "daniel.ritter@metallbau-weber.de", role: "MANAGER" },
  { id: "m-novak", name: "Sabine Novak", email: "sabine.novak@metallbau-weber.de", role: "VIEWER" },
];

/** Per-locale text for one row. Everything else is locale-independent. */
interface RowText {
  title: string;
  subjectLabel: string;
  area: string;
}

interface DeRow extends Omit<SeedRow, "title" | "subjectLabel" | "area"> {
  text: Record<DeLocale, RowText>;
}

// Same spread as the Romanian seed: four overdue, eight inside the 60-day
// amber band, sixteen on a long green tail.
const ROWS: DeRow[] = [
  // --- überfällig (rot) ---
  {
    id: "ob-01",
    type: "TRAINING",
    subjectType: "PERSON",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: -21,
    recurrence: "P1Y",
    legalBasis: "ArbSchG § 12 Abs. 1; DGUV Vorschrift 1 § 4 Abs. 1",
    window: 365,
    text: {
      de: {
        title: "Jährliche Unterweisung Arbeitsschutz — Schlosserei",
        subjectLabel: "Schlosserei (9 Beschäftigte)",
        area: "Fertigung",
      },
      en: {
        title: "Annual safety briefing (§ 12 ArbSchG) — metalwork shop",
        subjectLabel: "Metalwork shop (9 employees)",
        area: "Production",
      },
    },
  },
  {
    id: "ob-02",
    type: "EQUIPMENT_INSPECTION",
    subjectType: "ASSET",
    siteId: "site-aug",
    ownerId: "m-kessler",
    until: -11,
    recurrence: "P1Y",
    legalBasis: "BetrSichV § 14, § 16; DGUV Vorschrift 52",
    window: 365,
    text: {
      de: {
        title: "Wiederkehrende Prüfung — Brückenkran 5 t",
        subjectLabel: "Brückenkran BK-02 / Halle 1",
        area: "Instandhaltung",
      },
      en: {
        title: "Periodic inspection — 5 t overhead crane",
        subjectLabel: "Overhead crane BK-02 / Halle 1",
        area: "Maintenance",
      },
    },
  },
  {
    id: "ob-03",
    type: "SDS_REVIEW",
    subjectType: "CHEMICAL",
    siteId: "site-aug",
    ownerId: null,
    until: -5,
    recurrence: "P1Y",
    legalBasis: "REACH-VO (EG) 1907/2006 Art. 31; GefStoffV § 6",
    window: 365,
    text: {
      de: {
        title: "Überprüfung Sicherheitsdatenblatt — Korrosionsschutzgrundierung",
        subjectLabel: "Korrosionsschutzgrundierung KG-200",
        area: "Fertigung",
      },
      en: {
        title: "Safety data sheet review — corrosion primer",
        subjectLabel: "Corrosion primer KG-200",
        area: "Production",
      },
    },
  },
  {
    id: "ob-04",
    type: "EQUIPMENT_INSPECTION",
    subjectType: "ASSET",
    siteId: "site-ger",
    ownerId: "m-kessler",
    until: -2,
    recurrence: "P1Y",
    legalBasis: "DGUV Regel 112-198; BetrSichV § 14",
    window: 365,
    text: {
      de: {
        title: "Sachkundigenprüfung PSA gegen Absturz — Charge A",
        subjectLabel: "6 × Auffanggurt",
        area: "Instandhaltung",
      },
      en: {
        title: "Competent-person check, fall-arrest PPE (PSAgA) — batch A",
        subjectLabel: "6 × fall-arrest harness",
        area: "Maintenance",
      },
    },
  },

  // --- läuft bald ab (gelb) ---
  {
    id: "ob-05",
    type: "FIRE_SAFETY",
    subjectType: "ASSET",
    siteId: "site-aug",
    ownerId: "m-kessler",
    until: 7,
    recurrence: "P2Y",
    legalBasis: "ASR A2.2; DIN 14406-4",
    window: 730,
    text: {
      de: {
        title: "Prüfung Feuerlöscher — Halle 1",
        subjectLabel: "22 × Feuerlöscher (Pulver, 6 kg)",
        area: "Brandschutz",
      },
      en: {
        title: "Fire extinguisher inspection (ASR A2.2) — Halle 1",
        subjectLabel: "22 × dry powder extinguisher, 6 kg",
        area: "Fire safety",
      },
    },
  },
  {
    id: "ob-06",
    type: "TRAINING",
    subjectType: "PERSON",
    siteId: "site-ger",
    ownerId: "m-ritter",
    until: 13,
    recurrence: "P1Y",
    legalBasis: "ArbSchG § 12 Abs. 1; DGUV Vorschrift 1 § 4 Abs. 1",
    window: 365,
    text: {
      de: {
        title: "Jährliche Unterweisung Arbeitsschutz — Lager",
        subjectLabel: "Lagerteam (7 Beschäftigte)",
        area: "Lager",
      },
      en: {
        title: "Annual safety briefing (§ 12 ArbSchG) — warehouse",
        subjectLabel: "Warehouse team (7 employees)",
        area: "Warehouse",
      },
    },
  },
  {
    id: "ob-07",
    type: "AUTHORIZATION",
    subjectType: "PERSON",
    siteId: "site-ger",
    ownerId: "m-ritter",
    until: 20,
    recurrence: "P1Y",
    legalBasis: "DGUV Grundsatz 308-001; DGUV Vorschrift 68",
    window: 365,
    text: {
      de: {
        title: "Fahrausweis Flurförderzeuge — jährliche Unterweisung",
        subjectLabel: "Markus Lehmann",
        area: "Lager",
      },
      en: {
        title: "Forklift licence (Staplerschein) — annual briefing",
        subjectLabel: "Markus Lehmann",
        area: "Warehouse",
      },
    },
  },
  {
    id: "ob-08",
    type: "ELECTRICAL",
    subjectType: "ASSET",
    siteId: "site-aug",
    ownerId: "m-kessler",
    until: 26,
    recurrence: "P6M",
    legalBasis: "DGUV Vorschrift 3 § 5; DIN VDE 0701-0702",
    window: 182,
    text: {
      de: {
        title: "Prüfung ortsveränderlicher elektrischer Betriebsmittel — Halle 1",
        subjectLabel: "Ortsveränderliche Betriebsmittel Halle 1",
        area: "Instandhaltung",
      },
      en: {
        title: "Portable electrical equipment test (DGUV V3) — Halle 1",
        subjectLabel: "Portable electrical equipment, Halle 1",
        area: "Maintenance",
      },
    },
  },
  {
    id: "ob-09",
    type: "TRAINING",
    subjectType: "PERSON",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: 33,
    recurrence: "P3Y",
    legalBasis: "DGUV Information 205-023; ASR A2.2 Abschnitt 7.3",
    window: 1095,
    text: {
      de: {
        title: "Ausbildung Brandschutzhelfer",
        subjectLabel: "5 Brandschutzhelfer (≥ 5 % der Beschäftigten)",
        area: "Brandschutz",
      },
      en: {
        title: "Fire marshal training (Brandschutzhelfer, ASR A2.2)",
        subjectLabel: "5 fire marshals (≥ 5 % of the workforce)",
        area: "Fire safety",
      },
    },
  },
  {
    id: "ob-10",
    type: "EQUIPMENT_INSPECTION",
    subjectType: "ASSET",
    siteId: "site-ger",
    ownerId: "m-kessler",
    until: 41,
    recurrence: "P1Y",
    legalBasis: "DGUV Vorschrift 68 § 37; BetrSichV § 14",
    window: 365,
    text: {
      de: {
        title: "Prüfung Flurförderzeuge — Gabelstapler 2,5 t",
        subjectLabel: "Gabelstapler GS-04",
        area: "Lager",
      },
      en: {
        title: "Forklift inspection (DGUV V68) — 2.5 t forklift",
        subjectLabel: "Forklift GS-04",
        area: "Warehouse",
      },
    },
  },
  {
    id: "ob-11",
    type: "INSURANCE",
    subjectType: "DOCUMENT",
    siteId: "site-aug",
    ownerId: "m-weber",
    until: 52,
    recurrence: "P1Y",
    legalBasis: "—",
    window: 365,
    text: {
      de: {
        title: "Betriebshaftpflichtversicherung — Ablauf",
        subjectLabel: "Police 4471-22",
        area: "Verwaltung",
      },
      en: {
        title: "Public liability insurance (Betriebshaftpflicht) — expiry",
        subjectLabel: "Policy 4471-22",
        area: "Administration",
      },
    },
  },
  {
    id: "ob-12",
    type: "AUTHORIZATION",
    subjectType: "SITE",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: 58,
    recurrence: "P1Y",
    legalBasis: "ArbSchG § 5, § 6",
    window: 365,
    text: {
      de: {
        title: "Gefährdungsbeurteilung — Überprüfung und Fortschreibung",
        subjectLabel: "Werk Augsburg",
        area: "Arbeitssicherheit",
      },
      en: {
        title: "Risk assessment review (§§ 5, 6 ArbSchG)",
        subjectLabel: "Werk Augsburg",
        area: "Safety",
      },
    },
  },

  // --- gültig (grün) ---
  {
    id: "ob-13",
    type: "TRAINING",
    subjectType: "PERSON",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: 86,
    recurrence: null,
    legalBasis: "ArbSchG § 12; DGUV Vorschrift 1 § 4",
    window: 90,
    text: {
      de: {
        title: "Erstunterweisung Arbeitsschutz",
        subjectLabel: "Neue Beschäftigte — Q4",
        area: "Arbeitssicherheit",
      },
      en: {
        title: "Initial safety briefing (§ 12 ArbSchG)",
        subjectLabel: "New starters — Q4",
        area: "Safety",
      },
    },
  },
  {
    id: "ob-14",
    type: "EQUIPMENT_INSPECTION",
    subjectType: "ASSET",
    siteId: "site-aug",
    ownerId: "m-kessler",
    until: 99,
    recurrence: "P2Y",
    legalBasis: "BetrSichV Anhang 2 Abschnitt 4 Nr. 5.9",
    window: 730,
    text: {
      de: {
        title: "Wiederkehrende Prüfung Druckbehälter — äußere Prüfung",
        subjectLabel: "Druckluftbehälter DB-01 (Kompressor)",
        area: "Instandhaltung",
      },
      en: {
        title: "Pressure vessel inspection (BetrSichV Anhang 2) — external",
        subjectLabel: "Compressed-air receiver DB-01 (compressor)",
        area: "Maintenance",
      },
    },
  },
  {
    id: "ob-15",
    type: "PPE",
    subjectType: "PERSON",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: 115,
    recurrence: "P1Y",
    legalBasis: "PSA-Benutzungsverordnung § 2; ArbSchG § 3",
    window: 365,
    text: {
      de: {
        title: "PSA-Bereitstellung und Prüfung — Fertigung",
        subjectLabel: "Fertigung (24 Beschäftigte)",
        area: "Fertigung",
      },
      en: {
        title: "PPE provision and check (PSA-BV § 2) — production",
        subjectLabel: "Production (24 employees)",
        area: "Production",
      },
    },
  },
  {
    id: "ob-16",
    type: "FIRE_SAFETY",
    subjectType: "ASSET",
    siteId: "site-aug",
    ownerId: "m-kessler",
    until: 128,
    recurrence: "P1Y",
    legalBasis: "DIN 14461-1; DIN 14462",
    window: 365,
    text: {
      de: {
        title: "Prüfung Wandhydranten",
        subjectLabel: "Halle 1 — 5 Wandhydranten",
        area: "Brandschutz",
      },
      en: {
        title: "Wall hydrant inspection (DIN 14461-1)",
        subjectLabel: "Halle 1 — 5 wall hydrants",
        area: "Fire safety",
      },
    },
  },
  {
    id: "ob-17",
    type: "ISO_AUDIT",
    subjectType: "DOCUMENT",
    siteId: "site-aug",
    ownerId: "m-weber",
    until: 144,
    recurrence: "P1Y",
    legalBasis: "ISO 45001:2018 Abschn. 9.2",
    window: 365,
    text: {
      de: {
        title: "Überwachungsaudit ISO 45001",
        subjectLabel: "Zertifikat 45001-DE-7714",
        area: "Verwaltung",
      },
      en: {
        title: "ISO 45001 surveillance audit",
        subjectLabel: "Certificate 45001-DE-7714",
        area: "Administration",
      },
    },
  },
  {
    id: "ob-18",
    type: "TRAINING",
    subjectType: "PERSON",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: 155,
    recurrence: "P2Y",
    legalBasis: "DGUV Vorschrift 1 § 26; ArbSchG § 10",
    window: 730,
    text: {
      de: {
        title: "Fortbildung Ersthelfer",
        subjectLabel: "4 Ersthelfer",
        area: "Arbeitssicherheit",
      },
      en: {
        title: "First-aider refresher (DGUV V1 § 26)",
        subjectLabel: "4 first aiders",
        area: "Safety",
      },
    },
  },
  {
    id: "ob-19",
    type: "ELECTRICAL",
    subjectType: "ASSET",
    siteId: "site-aug",
    ownerId: "m-kessler",
    until: 171,
    recurrence: "P4Y",
    legalBasis: "DGUV Vorschrift 3 § 5; DIN VDE 0105-100",
    window: 1460,
    text: {
      de: {
        title: "Prüfung ortsfester elektrischer Anlagen",
        subjectLabel: "Werk Augsburg — Unterverteilungen",
        area: "Instandhaltung",
      },
      en: {
        title: "Fixed electrical installation test (DGUV V3, 4-yearly)",
        subjectLabel: "Werk Augsburg — sub-distribution boards",
        area: "Maintenance",
      },
    },
  },
  {
    id: "ob-20",
    type: "TRAINING",
    subjectType: "PERSON",
    siteId: "site-aug",
    ownerId: "m-kessler",
    until: 184,
    recurrence: "P1Y",
    legalBasis: "BetrSichV § 12; DGUV Vorschrift 68",
    window: 365,
    text: {
      de: {
        title: "Jährliche Unterweisung Kranführer / Staplerfahrer",
        subjectLabel: "Kran- und Staplerfahrer (6 Personen)",
        area: "Fertigung",
      },
      en: {
        title: "Annual briefing, crane and forklift operators (DGUV V68)",
        subjectLabel: "Crane and forklift operators (6 people)",
        area: "Production",
      },
    },
  },
  {
    id: "ob-21",
    type: "EQUIPMENT_INSPECTION",
    subjectType: "ASSET",
    siteId: "site-ger",
    ownerId: "m-kessler",
    until: 199,
    recurrence: "P1Y",
    legalBasis: "DGUV Information 208-016; BetrSichV § 14",
    window: 365,
    text: {
      de: {
        title: "Prüfung Leitern und Tritte",
        subjectLabel: "18 × Leiter / Tritt",
        area: "Instandhaltung",
      },
      en: {
        title: "Ladder and step inspection (DGUV Information 208-016)",
        subjectLabel: "18 × ladder / step unit",
        area: "Maintenance",
      },
    },
  },
  {
    id: "ob-22",
    type: "SDS_REVIEW",
    subjectType: "CHEMICAL",
    siteId: "site-aug",
    ownerId: "m-kessler",
    until: 213,
    recurrence: "P1Y",
    legalBasis: "REACH-VO (EG) 1907/2006 Art. 31",
    window: 365,
    text: {
      de: {
        title: "Überprüfung Sicherheitsdatenblatt — Kaltreiniger",
        subjectLabel: "Kaltreiniger KR-50",
        area: "Instandhaltung",
      },
      en: {
        title: "Safety data sheet review — cold cleaner",
        subjectLabel: "Cold cleaner KR-50",
        area: "Maintenance",
      },
    },
  },
  {
    id: "ob-23",
    type: "AUTHORIZATION",
    subjectType: "DOCUMENT",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: 228,
    recurrence: "P1Y",
    legalBasis: "GefStoffV § 6 Abs. 12",
    window: 365,
    text: {
      de: {
        title: "Gefahrstoffverzeichnis — Aktualisierung",
        subjectLabel: "Gefahrstoffverzeichnis 2026",
        area: "Fertigung",
      },
      en: {
        title: "Hazardous substances register update (GefStoffV § 6)",
        subjectLabel: "Gefahrstoffverzeichnis 2026",
        area: "Production",
      },
    },
  },
  {
    id: "ob-24",
    type: "TRAINING",
    subjectType: "PERSON",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: 242,
    recurrence: "P1Y",
    legalBasis: "GefStoffV § 14 Abs. 2",
    window: 365,
    text: {
      de: {
        title: "Jährliche Gefahrstoffunterweisung",
        subjectLabel: "Oberflächentechnik (6 Beschäftigte)",
        area: "Fertigung",
      },
      en: {
        title: "Annual hazardous substances briefing (GefStoffV § 14)",
        subjectLabel: "Surface treatment (6 employees)",
        area: "Production",
      },
    },
  },
  {
    id: "ob-25",
    type: "FIRE_SAFETY",
    subjectType: "SITE",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: 259,
    recurrence: "P1Y",
    legalBasis: "ASR A2.3; ArbSchG § 10 Abs. 1",
    window: 365,
    text: {
      de: {
        title: "Evakuierungsübung",
        subjectLabel: "Werk Augsburg",
        area: "Brandschutz",
      },
      en: {
        title: "Evacuation drill (ASR A2.3)",
        subjectLabel: "Werk Augsburg",
        area: "Fire safety",
      },
    },
  },
  {
    id: "ob-26",
    type: "EQUIPMENT_INSPECTION",
    subjectType: "ASSET",
    siteId: "site-aug",
    ownerId: "m-kessler",
    until: 274,
    recurrence: "P1Y",
    legalBasis: "BetrSichV § 14; DGUV Regel 100-500",
    window: 365,
    text: {
      de: {
        title: "Prüfung Lastaufnahmemittel und Anschlagmittel",
        subjectLabel: "Ketten, Gurte, Schäkel — Halle 1",
        area: "Fertigung",
      },
      en: {
        title: "Lifting accessory inspection (DGUV Regel 100-500)",
        subjectLabel: "Chains, slings, shackles — Halle 1",
        area: "Production",
      },
    },
  },
  {
    id: "ob-27",
    type: "PPE",
    subjectType: "ASSET",
    siteId: "site-aug",
    ownerId: "m-brandt",
    until: 291,
    recurrence: "P1Y",
    legalBasis: "PSA-Benutzungsverordnung § 2; DGUV Regel 112-190",
    window: 365,
    text: {
      de: {
        title: "Prüfung Atemschutzmasken",
        subjectLabel: "10 × Halbmaske A2P3",
        area: "Fertigung",
      },
      en: {
        title: "Respirator inspection (DGUV Regel 112-190)",
        subjectLabel: "10 × half mask A2P3",
        area: "Production",
      },
    },
  },
  {
    id: "ob-28",
    type: "ISO_AUDIT",
    subjectType: "DOCUMENT",
    siteId: "site-aug",
    ownerId: "m-weber",
    until: 318,
    recurrence: "P1Y",
    legalBasis: "ISO 45001:2018 Abschn. 9.2.2",
    window: 365,
    text: {
      de: {
        title: "Internes Audit Arbeitsschutz",
        subjectLabel: "Auditprogramm 2026",
        area: "Arbeitssicherheit",
      },
      en: {
        title: "Internal safety audit",
        subjectLabel: "Audit programme 2026",
        area: "Safety",
      },
    },
  },
];

// A handful of rows carry evidence, generated documents, audit trail and
// alert history, so those sections aren't all empty on first look. Evidence
// file names stay German in both languages: they are the names of real files
// a German company would actually have on disk.
interface DeExtras {
  evidence?: { fileName: string; uploadedDaysAgo: number; sha256: string }[];
  documents?: {
    createdDaysAgo: number;
    legalBasis: string;
    text: Record<DeLocale, { title: string; body: string }>;
  }[];
  audit?: { daysAgo: number; hhmm: string; actor: string; text: Record<DeLocale, string> }[];
  alerts?: { daysAgo: number; hhmm: string; type: SandboxAlertEntry["type"]; sentTo: string }[];
}

const PSA_DOC_DE = `# Betriebsanweisung — Persönliche Schutzausrüstung, Fertigung

**Bereich:** Fertigung · **Rechtsgrundlage:** PSA-Benutzungsverordnung § 2; ArbSchG § 3
**Überprüfung:** jährlich

## 1. Zweck
Regelt das Tragen, Prüfen und Ersetzen der persönlichen Schutzausrüstung
(PSA) im Fertigungsbereich.

## 2. Anwendungsbereich
Alle Personen, die die Fertigungshalle betreten, einschließlich Besuchern
und Beschäftigten von Fremdfirmen.

## 3. Verpflichtende PSA
- Sicherheitsschuhe mit Zehenschutzkappe (S3)
- Schutzbrille
- Gehörschutz (gekennzeichnete Bereiche > 85 dB(A))
- Schutzhandschuhe gegen mechanische Risiken beim Handhaben
- Schweißerschutzschild und Schweißerschutzkleidung bei Schweißarbeiten

## 4. Pflichten der Beschäftigten
PSA vor jeder Benutzung prüfen. Mängel sind der Vorgesetzten oder dem
Vorgesetzten unverzüglich zu melden; mangelhafte Ausrüstung wird sofort
ausgesondert.

## 5. Prüfung und Ersatz
Die Werkstattleitung prüft den Zustand der PSA monatlich. Der Ersatz erfolgt
nach Ablauf der vom Hersteller angegebenen Gebrauchsdauer oder bei jeder
festgestellten Beschädigung.

---
*Von GED erstellter Entwurf. Vor der Freigabe prüfen und anpassen.*`;

const PSA_DOC_EN = `# Operating instruction (Betriebsanweisung) — personal protective equipment, production

**Area:** Production · **Legal basis:** PSA-Benutzungsverordnung § 2; ArbSchG § 3
**Review:** annually

## 1. Purpose
Sets the rules for wearing, checking and replacing personal protective
equipment (PPE) in the production area.

## 2. Scope
Everyone entering the production hall, including visitors and contractors'
employees.

## 3. Mandatory PPE
- Safety footwear with toe protection (S3)
- Safety glasses
- Hearing protection (marked areas above 85 dB(A))
- Protective gloves against mechanical risks when handling
- Welding shield and welding protective clothing for welding work

## 4. Employees' duties
Check PPE before every use. Report any defect to your supervisor
immediately; defective equipment is withdrawn from use at once.

## 5. Checking and replacement
The workshop manager checks the condition of the PPE monthly. Equipment is
replaced at the end of the service life stated by the manufacturer, or
whenever damage is found.

---
*Draft generated by GED. Check and adapt it before approval.*`;

const EXTRAS: Record<string, DeExtras> = {
  "ob-01": {
    evidence: [
      {
        fileName: "unterweisungsnachweis-schlosserei-2025.pdf",
        uploadedDaysAgo: 344,
        sha256: "b71d04ca98e3f2650a17",
      },
    ],
    audit: [
      {
        daysAgo: 344,
        hhmm: "09:12",
        actor: "Katrin Brandt",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
      {
        daysAgo: 344,
        hhmm: "09:15",
        actor: "Katrin Brandt",
        text: { de: "hat einen Nachweis hochgeladen", en: "uploaded evidence" },
      },
      {
        daysAgo: 21,
        hhmm: "06:00",
        actor: "system",
        text: { de: "hat die Pflicht als überfällig markiert", en: "marked the obligation overdue" },
      },
    ],
    alerts: [
      { daysAgo: 81, hhmm: "06:00", type: "T60", sentTo: "katrin.brandt@metallbau-weber.de" },
      { daysAgo: 51, hhmm: "06:00", type: "T30", sentTo: "katrin.brandt@metallbau-weber.de" },
      { daysAgo: 28, hhmm: "06:00", type: "T7", sentTo: "katrin.brandt@metallbau-weber.de" },
      { daysAgo: 21, hhmm: "06:00", type: "OVERDUE", sentTo: "thomas.weber@metallbau-weber.de" },
    ],
  },
  "ob-02": {
    evidence: [
      { fileName: "pruefbericht-brueckenkran-BK-02.pdf", uploadedDaysAgo: 376, sha256: "2fa6c3109de47b85cc02" },
    ],
    audit: [
      {
        daysAgo: 376,
        hhmm: "11:35",
        actor: "Jürgen Keßler",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
      {
        daysAgo: 376,
        hhmm: "11:39",
        actor: "Jürgen Keßler",
        text: { de: "hat einen Nachweis hochgeladen", en: "uploaded evidence" },
      },
      {
        daysAgo: 11,
        hhmm: "06:00",
        actor: "system",
        text: { de: "hat die Pflicht als überfällig markiert", en: "marked the obligation overdue" },
      },
    ],
    alerts: [
      { daysAgo: 71, hhmm: "06:00", type: "T60", sentTo: "juergen.kessler@metallbau-weber.de" },
      { daysAgo: 41, hhmm: "06:00", type: "T30", sentTo: "juergen.kessler@metallbau-weber.de" },
      { daysAgo: 18, hhmm: "06:00", type: "T7", sentTo: "juergen.kessler@metallbau-weber.de" },
      { daysAgo: 11, hhmm: "06:00", type: "OVERDUE", sentTo: "thomas.weber@metallbau-weber.de" },
    ],
  },
  "ob-03": {
    audit: [
      {
        daysAgo: 370,
        hhmm: "15:06",
        actor: "Thomas Weber",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
    ],
    alerts: [
      { daysAgo: 65, hhmm: "06:00", type: "T60", sentTo: "arbeitsschutz@metallbau-weber.de" },
      { daysAgo: 35, hhmm: "06:00", type: "T30", sentTo: "arbeitsschutz@metallbau-weber.de" },
      { daysAgo: 5, hhmm: "06:00", type: "OVERDUE", sentTo: "arbeitsschutz@metallbau-weber.de" },
    ],
  },
  "ob-05": {
    evidence: [
      { fileName: "pruefprotokoll-feuerloescher-halle1.pdf", uploadedDaysAgo: 723, sha256: "c40be917a2d35f6018ea" },
    ],
    audit: [
      {
        daysAgo: 723,
        hhmm: "08:20",
        actor: "Jürgen Keßler",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
      {
        daysAgo: 723,
        hhmm: "08:27",
        actor: "Jürgen Keßler",
        text: { de: "hat einen Nachweis hochgeladen", en: "uploaded evidence" },
      },
    ],
    alerts: [{ daysAgo: 53, hhmm: "06:00", type: "T60", sentTo: "juergen.kessler@metallbau-weber.de" }],
  },
  "ob-07": {
    evidence: [
      { fileName: "fahrausweis-lehmann.pdf", uploadedDaysAgo: 345, sha256: "90e2fd4418bb7c036a5d" },
    ],
    audit: [
      {
        daysAgo: 345,
        hhmm: "13:02",
        actor: "Daniel Ritter",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
      {
        daysAgo: 345,
        hhmm: "13:05",
        actor: "Daniel Ritter",
        text: { de: "hat einen Nachweis hochgeladen", en: "uploaded evidence" },
      },
    ],
    alerts: [{ daysAgo: 40, hhmm: "06:00", type: "T60", sentTo: "daniel.ritter@metallbau-weber.de" }],
  },
  "ob-08": {
    evidence: [
      { fileName: "dguv-v3-pruefliste-halle1.pdf", uploadedDaysAgo: 156, sha256: "7d3109fc5ba4e2870f16" },
    ],
    audit: [
      {
        daysAgo: 156,
        hhmm: "10:08",
        actor: "Jürgen Keßler",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
      {
        daysAgo: 156,
        hhmm: "10:14",
        actor: "Jürgen Keßler",
        text: { de: "hat einen Nachweis hochgeladen", en: "uploaded evidence" },
      },
      {
        daysAgo: 34,
        hhmm: "06:00",
        actor: "system",
        text: { de: "hat eine Erinnerung gesendet", en: "sent a reminder" },
      },
    ],
    alerts: [{ daysAgo: 34, hhmm: "06:00", type: "T60", sentTo: "juergen.kessler@metallbau-weber.de" }],
  },
  "ob-13": {
    audit: [
      {
        daysAgo: 3,
        hhmm: "14:41",
        actor: "Katrin Brandt",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
    ],
  },
  "ob-15": {
    evidence: [
      { fileName: "psa-ausgabeliste-fertigung.pdf", uploadedDaysAgo: 250, sha256: "15cc8e2b70da9f43b681" },
    ],
    documents: [
      {
        createdDaysAgo: 58,
        legalBasis: "PSA-Benutzungsverordnung § 2; ArbSchG § 3",
        text: {
          de: {
            title: "Betriebsanweisung — Persönliche Schutzausrüstung, Fertigung",
            body: PSA_DOC_DE,
          },
          en: {
            title: "Betriebsanweisung — personal protective equipment, production",
            body: PSA_DOC_EN,
          },
        },
      },
    ],
    audit: [
      {
        daysAgo: 250,
        hhmm: "09:01",
        actor: "Katrin Brandt",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
      {
        daysAgo: 250,
        hhmm: "09:06",
        actor: "Katrin Brandt",
        text: { de: "hat einen Nachweis hochgeladen", en: "uploaded evidence" },
      },
      {
        daysAgo: 58,
        hhmm: "16:18",
        actor: "Thomas Weber",
        text: { de: "hat ein Dokument erstellt", en: "generated a document" },
      },
    ],
  },
  "ob-17": {
    evidence: [
      { fileName: "zertifikat-iso-45001.pdf", uploadedDaysAgo: 221, sha256: "e5471ab90c2df8631704" },
      { fileName: "auditbericht-ueberwachung.pdf", uploadedDaysAgo: 221, sha256: "38b0c7e215fa49d6c083" },
    ],
    audit: [
      {
        daysAgo: 221,
        hhmm: "12:26",
        actor: "Thomas Weber",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
      {
        daysAgo: 221,
        hhmm: "12:31",
        actor: "Thomas Weber",
        text: { de: "hat einen Nachweis hochgeladen", en: "uploaded evidence" },
      },
      {
        daysAgo: 221,
        hhmm: "12:33",
        actor: "Thomas Weber",
        text: { de: "hat einen Nachweis hochgeladen", en: "uploaded evidence" },
      },
    ],
  },
  "ob-20": {
    evidence: [
      { fileName: "unterweisung-kranfuehrer-2026.pdf", uploadedDaysAgo: 181, sha256: "a92f6d08c417be253dd9" },
    ],
    audit: [
      {
        daysAgo: 181,
        hhmm: "07:52",
        actor: "Jürgen Keßler",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
      {
        daysAgo: 181,
        hhmm: "07:56",
        actor: "Jürgen Keßler",
        text: { de: "hat einen Nachweis hochgeladen", en: "uploaded evidence" },
      },
      {
        daysAgo: 181,
        hhmm: "08:01",
        actor: "Jürgen Keßler",
        text: { de: "hat die Pflicht erneuert", en: "renewed the obligation" },
      },
    ],
  },
  "ob-25": {
    audit: [
      {
        daysAgo: 103,
        hhmm: "11:07",
        actor: "Katrin Brandt",
        text: { de: "hat die Pflicht angelegt", en: "created the obligation" },
      },
      {
        daysAgo: 102,
        hhmm: "09:33",
        actor: "Thomas Weber",
        text: { de: "hat die Verantwortliche geändert", en: "changed the owner" },
      },
    ],
  },
};

/**
 * The German world, resolved into one language. `locale` only picks which
 * side of each text pair is used — the company, the dates, the people and
 * the legal references are identical for /de/sandbox and /en/sandbox.
 */
export function buildDeWorld(locale: Locale): SandboxWorld {
  const l = lang(locale);

  const rows: SeedRow[] = ROWS.map(({ text, ...rest }) => ({
    ...rest,
    title: text[l].title,
    subjectLabel: text[l].subjectLabel,
    area: text[l].area,
  }));

  const extras: Record<string, SeedExtras> = {};
  for (const [id, e] of Object.entries(EXTRAS)) {
    extras[id] = {
      evidence: e.evidence,
      alerts: e.alerts,
      documents: e.documents?.map((d) => ({
        title: d.text[l].title,
        legalBasis: d.legalBasis,
        createdDaysAgo: d.createdDaysAgo,
        body: d.text[l].body,
      })),
      audit: e.audit?.map((a) => ({
        daysAgo: a.daysAgo,
        hhmm: a.hhmm,
        actor: a.actor,
        summary: a.text[l],
      })),
    };
  }

  return {
    locale,
    tenant: {
      name: "Metallbau Weber GmbH",
      country: "DE",
      expiringSoonDays: 60,
      alertsEnabled: true,
      alertRecipient: "arbeitsschutz@metallbau-weber.de",
    },
    sites: SITES,
    members: MEMBERS,
    rows,
    extras,
  };
}
