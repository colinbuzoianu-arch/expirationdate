// The sandbox speaks Romanian only, so it binds the translator once here
// rather than threading a locale through every component. Everything the
// real app already says comes from lib/i18n/app.ro.ts — the sandbox must
// never paraphrase a string the product already has a translation for, or
// the walkthrough stops matching the thing it's selling. SANDBOX_RO below
// holds only the copy that exists nowhere else: the banner, the role
// switcher, the reset control and the export preview.

import { createTranslator } from "@/lib/i18n";

export const t = createTranslator("ro");

export const SANDBOX_RO = {
  bannerTitle: "Sandbox.",
  bannerBody:
    "Te uiți la registrul unei firme fictive, Metalica Vest SRL. Poți încerca orice — adaugă, editează, reînnoiește, importă, exportă. Nimic nu se salvează după ce închizi fila.",
  bannerCta: "Solicită acces anticipat →",

  roleLabel: "Rol",
  roleHint: "Schimbă rolul ca să vezi ce permite fiecare.",
  role: {
    ADMIN: "Administrator",
    MANAGER: "Manager",
    VIEWER: "Vizualizare",
  } as const,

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

  importSampleButton: "Folosește fișierul exemplu",
  importSampleNote:
    "Nu ai un fișier la îndemână? Încarcă exemplul nostru de registru în Excel și parcurge maparea pe date reale.",
  importSandboxFileNote: "Fișierul este citit în browser, nu se încarcă nicăieri.",

  setupIntakeTitle: "Răspunsurile tale",
  setupRunAgain: "Rulează din nou cu alte răspunsuri",

  obligationDeleted: "Obligația a fost ștearsă din registru.",
  settingsSaved: "Setările au fost salvate.",
} as const;
