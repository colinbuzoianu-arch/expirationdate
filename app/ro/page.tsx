import type { Metadata } from "next";
import LandingRO from "./LandingRO";

const BASE_URL = "https://getexpirationdate.com";

export const metadata: Metadata = {
  title: "GED — Get Expiration Date | Conformitate SSM, la timp",
  description:
    "GED este radarul live pentru obligațiile de sănătate și securitate în muncă — instruiri, EIP, echipamente, substanțe chimice, autorizații — cu alerte înainte de expirare și un registru gata de audit dintr-un clic.",
  alternates: {
    canonical: `${BASE_URL}/ro`,
    languages: {
      en: `${BASE_URL}/`,
      ro: `${BASE_URL}/ro`,
      de: `${BASE_URL}/de`,
      "x-default": `${BASE_URL}/`,
    },
  },
};

export default function Page() {
  return <LandingRO />;
}
