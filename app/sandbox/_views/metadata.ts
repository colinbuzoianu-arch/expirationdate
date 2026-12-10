import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";

// One title/description per sandbox. A seeded walkthrough has no business in
// an index: it would compete with the real landing pages for the same
// queries — hence `index: false` on all three, `follow: true` so the links
// out of it still count.
const META: Record<Locale, { title: string; description: string }> = {
  ro: {
    title: "Sandbox — GED",
    description:
      "Încearcă GED pe un registru de conformitate complet, fără cont. Radar de expirări pentru SSM, ISCIR, PSI, EIP și autorizații.",
  },
  de: {
    title: "Sandbox — GED",
    description:
      "Testen Sie GED an einem vollständigen Pflichtenregister, ohne Konto. Fristenradar für Unterweisungen, Prüfungen nach BetrSichV und DGUV V3, Brandschutz, PSA und Genehmigungen.",
  },
  en: {
    title: "Sandbox — GED",
    description:
      "Try GED on a complete compliance register, no account needed. An expiry radar for safety training, equipment inspections, fire safety, PPE and permits — on a German site.",
  },
};

export function sandboxMetadata(locale: Locale): Metadata {
  return { ...META[locale], robots: { index: false, follow: true } };
}
