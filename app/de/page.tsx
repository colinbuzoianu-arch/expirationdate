import type { Metadata } from "next";
import LandingDE from "./LandingDE";

const BASE_URL = "https://getexpirationdate.com";

export const metadata: Metadata = {
  title: "GED — Get Expiration Date | Arbeitsschutz-Fristen im Griff",
  description:
    "GED ist der Live-Radar für Arbeitsschutz-Pflichten — Schulungen, PSA, Anlagen, Chemikalien, Genehmigungen — mit Warnungen vor jedem Ablauf und einem prüfungsbereiten Nachweis per Klick.",
  alternates: {
    canonical: `${BASE_URL}/de`,
    languages: {
      en: `${BASE_URL}/`,
      ro: `${BASE_URL}/ro`,
      de: `${BASE_URL}/de`,
      "x-default": `${BASE_URL}/`,
    },
  },
};

export default function Page() {
  return <LandingDE />;
}
