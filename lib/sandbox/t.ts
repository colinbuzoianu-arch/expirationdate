// The sandbox speaks three languages: Romanian at /sandbox, German at
// /de/sandbox and English at /en/sandbox. The locale is NEVER a module-level
// singleton here — Next serves concurrent requests for all three prefixes in
// one process, so "the current locale" can only be a value threaded through
// the provider (see the same reasoning in lib/i18n/index.ts). Everything the
// real app already says comes from lib/i18n/app.{ro,de,en}.ts; the sandbox
// must never paraphrase a string the product already has a translation for,
// or the walkthrough stops matching the thing it's selling. The tables below
// hold only the copy that exists nowhere else: the banner, the role switcher,
// the reset control, the export preview and the sandbox's own audit phrases.

import type { Locale } from "@/lib/i18n";

/** Fills `{name}`-style placeholders in a sandbox string. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce((str, [k, v]) => str.replace(`{${k}}`, String(v)), template);
}

const ro = {
  bannerTitle: "Sandbox.",
  bannerBody:
    "Te uiți la registrul unei firme fictive, Metalica Vest SRL. Poți încerca orice — adaugă, editează, reînnoiește, importă, exportă. Nimic nu se salvează după ce închizi fila.",
  bannerCta: "Solicită acces anticipat →",

  langLabel: "Limbă",

  roleLabel: "Rol",
  roleHint: "Schimbă rolul ca să vezi ce permite fiecare.",

  reset: "Resetează sandboxul",
  resetConfirm: "Resetezi sandboxul la datele inițiale?",

  nav: {
    register: "Registru",
    export: "Raport de audit",
  },

  viewerBlocked: "Rolul de vizualizare nu permite această acțiune. Comută pe Administrator sau Manager.",

  deleteObligation: "Șterge",
  deleteConfirm: "Ștergi această obligație din registru?",

  evidencePickFile: "Alege un fișier (nu se încarcă nimic)",
  evidenceSandboxNote:
    "În sandbox dovada se înregistrează doar ca nume de fișier — fișierul în sine nu părăsește calculatorul tău.",

  ocrSandboxNote: "Citire simulată, pe baza datelor din sandbox.",

  draftBadge: "Ciornă — neaprobată",

  exportTitle: "Raport de audit",
  exportIntro:
    "Exact ce exportă GED pentru un inspector: registrul complet, cu status, temei legal și referințele dovezilor. Folosește Printează pentru a-l salva ca PDF.",
  exportPrint: "Printează / salvează ca PDF",
  exportGeneratedOn: "Generat la",
  exportCompany: "Firmă",
  exportTotals: "Total obligații",
  exportEvidenceRef: "Dovezi",
  exportNoEvidence: "—",
  exportLegalBasis: "Temei legal",
  exportBackToRegister: "← Înapoi la registru",
  exportStatus: {
    valid: "VALABIL",
    soon: "EXPIRĂ CURÂND",
    overdue: "RESTANT",
  },

  importSampleButton: "Folosește fișierul exemplu",
  importSampleNote:
    "Nu ai un fișier la îndemână? Încarcă exemplul nostru de registru în Excel și parcurge maparea pe date reale.",
  importSandboxFileNote: "Fișierul este citit în browser, nu se încarcă nicăieri.",
  importSampleFileName: "registru-exemplu.csv",

  setupIntakeTitle: "Răspunsurile tale",
  setupRunAgain: "Rulează din nou cu alte răspunsuri",
  setupPrefillDates: "Completează datele lipsă",

  obligationDeleted: "Obligația a fost ștearsă din registru.",
  settingsSaved: "Setările au fost salvate.",

  csvFileName: "registru-obligatii.csv",

  // Written into the audit trail by every mutation in lib/sandbox/store.tsx.
  // The real data layer writes its summaries in the tenant's language too.
  audit: {
    created: "a creat obligația",
    updated: "a modificat obligația",
    renewed: "a reînnoit obligația până la {date}",
    evidenceAdded: "a încărcat dovada „{name}”",
    extractionApplied: "a actualizat valabilitatea din certificat ({date})",
    documentGenerated: "a generat documentul „{title}”",
    reviewCreated: "a creat obligația de revizuire a documentului",
    imported: "a importat obligația dintr-un fișier",
    fromCatalogue: "a adăugat obligația din catalogul legal",
    assigned: "i-a atribuit obligația lui {name}",
    unassigned: "a lăsat obligația fără responsabil",
    medicalRemoved: "a șters un fișier cu date medicale",
  },
  documentReviewTitle: "Revizuire — {title}",
  /** The area a document's review obligation is filed under. */
  safetyArea: "SSM",

  // The product's intake options carry English labels
  // (lib/catalogue/intake.ts) — fine for the EN sandbox, not for the other
  // two. Translated here only; the catalogue's own legal strings are never
  // touched. An empty table falls back to the option's own English label.
  teamSandboxNote: "În sandbox nu se trimite niciun email — invitația apare doar în listă.",
  privacyTry: "Încearcă:",
  channelsSandboxNote: "În sandbox nu se trimite nimic în Teams sau Slack: adresa e verificată după aceleași reguli, iar mesajul îl vezi în previzualizare.",
  packPlaceholder: "În sandbox nu există fișiere reale; aici ar fi documentul original încărcat în GED.",
  tagsSandboxNote: "În sandbox, codul QR deschide eticheta în acest browser, cu datele din sandbox. Cu un cont, oricine o scanează vede starea reală.",
  medicalSandboxHint: "Încearcă: atașează un fișier numit, de exemplu, „fisa-aptitudine.pdf”, apoi apasă „Citește datele din certificat” — vezi cum refuză GED datele medicale.",
  privacySandboxNote: "În sandbox, exportul se generează în browser, iar ștergerea modifică doar datele din această filă.",
  calendarSandboxNote: "Cu un cont, aici primești două linkuri personale — obligațiile tale și tot registrul — pe care le adaugi cu un clic în Outlook, Google Calendar sau pe iPhone. În sandbox nu se generează linkuri.",
  digestPreviewTitle: "Rezumatul de luni",
  digestPreviewIntro: "Fiecare responsabil primește luni dimineața un singur email cu ce are de rezolvat. Alege o persoană ca să vezi emailul ei:",
  digestPreviewFor: "Previzualizare pentru",
  digestPreviewNone: "{name} nu are nimic de rezolvat — nu primește email luni.",

  countryLabels: {
    RO: "România",
    DE: "Germania",
    AT: "Austria",
    CH: "Elveția",
  } as Record<string, string>,
  industryLabels: {
    manufacturing_metal: "Producție — metal",
    manufacturing_food: "Producție — alimentar",
    manufacturing_wood: "Producție — lemn",
    manufacturing_chemical: "Producție — chimic",
    manufacturing_plastic: "Producție — mase plastice",
    manufacturing_general: "Producție — general",
    logistics_warehouse: "Logistică / depozitare",
    construction: "Construcții",
    office_admin: "Birou / administrativ",
    retail: "Comerț",
    other: "Altele",
  } as Record<string, string>,
};

/** The sandbox's own copy, one language. RO above is the reference shape. */
export type SandboxStrings = typeof ro;

const de: SandboxStrings = {
  bannerTitle: "Sandbox.",
  bannerBody:
    "Sie sehen das Register eines fiktiven Unternehmens, der Metallbau Weber GmbH. Probieren Sie alles aus — anlegen, bearbeiten, erneuern, importieren, exportieren. Nichts wird gespeichert, sobald Sie den Tab schließen.",
  bannerCta: "Frühzugriff sichern →",

  langLabel: "Sprache",

  roleLabel: "Rolle",
  roleHint: "Wechseln Sie die Rolle, um zu sehen, was jede erlaubt.",

  reset: "Sandbox zurücksetzen",
  resetConfirm: "Sandbox auf die Ausgangsdaten zurücksetzen?",

  nav: {
    register: "Register",
    export: "Prüfbericht",
  },

  viewerBlocked: "Die Leseansicht erlaubt diese Aktion nicht. Wechseln Sie auf Administrator oder Manager.",

  deleteObligation: "Löschen",
  deleteConfirm: "Diese Pflicht aus dem Register löschen?",

  evidencePickFile: "Datei auswählen (es wird nichts hochgeladen)",
  evidenceSandboxNote:
    "In der Sandbox wird der Nachweis nur als Dateiname erfasst — die Datei selbst verlässt Ihren Rechner nicht.",

  ocrSandboxNote: "Simuliertes Auslesen, auf Basis der Sandbox-Daten.",

  draftBadge: "Entwurf — nicht freigegeben",

  exportTitle: "Prüfbericht",
  exportIntro:
    "Genau das, was GED für eine Prüfung exportiert: das vollständige Register mit Status, Rechtsgrundlage und den Nachweisreferenzen. Über Drucken speichern Sie es als PDF.",
  exportPrint: "Drucken / als PDF speichern",
  exportGeneratedOn: "Erstellt am",
  exportCompany: "Unternehmen",
  exportTotals: "Pflichten insgesamt",
  exportEvidenceRef: "Nachweise",
  exportNoEvidence: "—",
  exportLegalBasis: "Rechtsgrundlage",
  exportBackToRegister: "← Zurück zum Register",
  exportStatus: {
    valid: "GÜLTIG",
    soon: "LÄUFT BALD AB",
    overdue: "ÜBERFÄLLIG",
  },

  importSampleButton: "Beispieldatei verwenden",
  importSampleNote:
    "Keine Datei zur Hand? Laden Sie unser Beispielregister aus Excel und gehen Sie die Zuordnung an echten Daten durch.",
  importSandboxFileNote: "Die Datei wird im Browser gelesen und nirgendwohin übertragen.",
  importSampleFileName: "beispiel-register.csv",

  setupIntakeTitle: "Ihre Antworten",
  setupRunAgain: "Mit anderen Antworten erneut ausführen",
  setupPrefillDates: "Fehlende Daten ausfüllen",

  obligationDeleted: "Die Pflicht wurde aus dem Register gelöscht.",
  settingsSaved: "Die Einstellungen wurden gespeichert.",

  csvFileName: "pflichtenregister.csv",

  audit: {
    created: "hat die Pflicht angelegt",
    updated: "hat die Pflicht bearbeitet",
    renewed: "hat die Pflicht bis {date} erneuert",
    evidenceAdded: "hat den Nachweis „{name}” hochgeladen",
    extractionApplied: "hat die Gültigkeit aus dem Zertifikat übernommen ({date})",
    documentGenerated: "hat das Dokument „{title}” erstellt",
    reviewCreated: "hat die Überprüfungspflicht für das Dokument angelegt",
    imported: "hat die Pflicht aus einer Datei importiert",
    fromCatalogue: "hat die Pflicht aus dem Rechtskatalog hinzugefügt",
    assigned: "hat die Pflicht {name} zugewiesen",
    unassigned: "hat die verantwortliche Person entfernt",
    medicalRemoved: "hat eine Datei mit Gesundheitsdaten gelöscht",
  },
  documentReviewTitle: "Überprüfung — {title}",
  safetyArea: "Arbeitssicherheit",

  teamSandboxNote: "In der Sandbox wird keine E-Mail verschickt – die Einladung erscheint nur in der Liste.",
  privacyTry: "Ausprobieren:",
  channelsSandboxNote: "In der Sandbox wird nichts an Teams oder Slack gesendet: Die Adresse wird nach denselben Regeln geprüft, die Nachricht sehen Sie in der Vorschau.",
  packPlaceholder: "In der Sandbox gibt es keine echten Dateien; hier läge das in GED hochgeladene Original.",
  tagsSandboxNote: "In der Sandbox öffnet der QR-Code das Etikett in diesem Browser, mit den Sandbox-Daten. Mit einem Konto sieht jeder, der scannt, den echten Status.",
  medicalSandboxHint: "Probieren Sie es: Hängen Sie z. B. „tauglichkeit.pdf” an und klicken Sie auf „Zertifikatsdaten auslesen” — so sehen Sie, wie GED Gesundheitsdaten ablehnt.",
  privacySandboxNote: "In der Sandbox wird der Export im Browser erzeugt, und die Löschung ändert nur die Daten in diesem Tab.",
  calendarSandboxNote: "Mit einem Konto erhalten Sie hier zwei persönliche Links – Ihre Pflichten und das gesamte Register –, die Sie mit einem Klick in Outlook, Google Kalender oder auf dem iPhone abonnieren. In der Sandbox werden keine Links erzeugt.",
  digestPreviewTitle: "Montagsübersicht",
  digestPreviewIntro: "Jede verantwortliche Person erhält montagmorgens eine einzige E-Mail mit dem, was ansteht. Wählen Sie eine Person, um ihre E-Mail zu sehen:",
  digestPreviewFor: "Vorschau für",
  digestPreviewNone: "Für {name} steht nichts an – am Montag kommt keine E-Mail.",

  countryLabels: {
    RO: "Rumänien",
    DE: "Deutschland",
    AT: "Österreich",
    CH: "Schweiz",
  },
  industryLabels: {
    manufacturing_metal: "Fertigung — Metall",
    manufacturing_food: "Fertigung — Lebensmittel",
    manufacturing_wood: "Fertigung — Holz",
    manufacturing_chemical: "Fertigung — Chemie",
    manufacturing_plastic: "Fertigung — Kunststoff",
    manufacturing_general: "Fertigung — allgemein",
    logistics_warehouse: "Logistik / Lager",
    construction: "Bau",
    office_admin: "Büro / Verwaltung",
    retail: "Handel",
    other: "Sonstiges",
  },
};

const en: SandboxStrings = {
  bannerTitle: "Sandbox.",
  bannerBody:
    "You're looking at the register of a fictional German company, Metallbau Weber GmbH. Try anything — add, edit, renew, import, export. Nothing is saved once you close the tab.",
  bannerCta: "Get early access →",

  langLabel: "Language",

  roleLabel: "Role",
  roleHint: "Switch role to see what each one allows.",

  reset: "Reset the sandbox",
  resetConfirm: "Reset the sandbox to its starting data?",

  nav: {
    register: "Register",
    export: "Audit report",
  },

  viewerBlocked: "The viewer role can't do this. Switch to Administrator or Manager.",

  deleteObligation: "Delete",
  deleteConfirm: "Delete this obligation from the register?",

  evidencePickFile: "Choose a file (nothing is uploaded)",
  evidenceSandboxNote:
    "In the sandbox the evidence is recorded as a file name only — the file itself never leaves your machine.",

  ocrSandboxNote: "Simulated read, based on the sandbox data.",

  draftBadge: "Draft — not approved",

  exportTitle: "Audit report",
  exportIntro:
    "Exactly what GED exports for an inspector: the full register, with status, legal basis and the evidence references. Use Print to save it as a PDF.",
  exportPrint: "Print / save as PDF",
  exportGeneratedOn: "Generated on",
  exportCompany: "Company",
  exportTotals: "Obligations in total",
  exportEvidenceRef: "Evidence",
  exportNoEvidence: "—",
  exportLegalBasis: "Legal basis",
  exportBackToRegister: "← Back to the register",
  exportStatus: {
    valid: "VALID",
    soon: "EXPIRING SOON",
    overdue: "OVERDUE",
  },

  importSampleButton: "Use the sample file",
  importSampleNote:
    "No file to hand? Load our sample register from Excel and walk the mapping through on real data.",
  importSandboxFileNote: "The file is read in your browser and uploaded nowhere.",
  importSampleFileName: "sample-register.csv",

  setupIntakeTitle: "Your answers",
  setupRunAgain: "Run again with different answers",
  setupPrefillDates: "Fill in the missing dates",

  obligationDeleted: "The obligation was deleted from the register.",
  settingsSaved: "Your settings were saved.",

  csvFileName: "obligation-register.csv",

  audit: {
    created: "created the obligation",
    updated: "edited the obligation",
    renewed: "renewed the obligation until {date}",
    evidenceAdded: "uploaded the evidence “{name}”",
    extractionApplied: "took the validity from the certificate ({date})",
    documentGenerated: "generated the document “{title}”",
    reviewCreated: "created the document's review obligation",
    imported: "imported the obligation from a file",
    fromCatalogue: "added the obligation from the legal catalogue",
    assigned: "assigned the obligation to {name}",
    unassigned: "removed the owner",
    medicalRemoved: "deleted a file with health data",
  },
  documentReviewTitle: "Review — {title}",
  safetyArea: "Safety",

  // Empty on purpose: lib/catalogue/intake.ts already carries English
  // labels, and the UI falls back to the option's own label.
  teamSandboxNote: "No email is sent in the sandbox — the invitation only appears in the list.",
  privacyTry: "Try:",
  channelsSandboxNote: "Nothing is sent to Teams or Slack from the sandbox: the address is checked by the same rules, and you see the message in the preview.",
  packPlaceholder: "The sandbox has no real files; the original document uploaded to GED would be here.",
  tagsSandboxNote: "In the sandbox the QR code opens the tag in this browser, with sandbox data. With an account, anyone who scans it sees the real status.",
  medicalSandboxHint: "Try it: attach a file named, say, \"medical-certificate.pdf\" and click \"Read certificate dates\" — you'll see GED refuse health data.",
  privacySandboxNote: "In the sandbox the export is built in your browser, and erasure only changes the data in this tab.",
  calendarSandboxNote: "With an account you get two personal links here — your obligations and the whole register — that you add to Outlook, Google Calendar or an iPhone in one click. The sandbox doesn't create links.",
  digestPreviewTitle: "Monday summary",
  digestPreviewIntro: "Every owner gets one email on Monday morning with what needs them. Pick a person to see theirs:",
  digestPreviewFor: "Preview for",
  digestPreviewNone: "{name} has nothing due — no email on Monday.",

  countryLabels: {},
  industryLabels: {},
};

export const SANDBOX_STRINGS: Record<Locale, SandboxStrings> = { ro, de, en };

export function sandboxStrings(locale: Locale): SandboxStrings {
  return SANDBOX_STRINGS[locale] ?? en;
}

/** The route prefix each sandbox lives under. RO keeps the bare /sandbox —
 *  live outreach links point at it. */
export const SANDBOX_BASE: Record<Locale, string> = {
  ro: "/sandbox",
  de: "/de/sandbox",
  en: "/en/sandbox",
};

/** The landing page the sandbox's "back to site" link returns to. */
export const SANDBOX_HOME: Record<Locale, string> = {
  ro: "/ro",
  de: "/de",
  en: "/",
};
