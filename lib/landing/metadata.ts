// Search and sharing metadata for the landing pages, per language: title and
// description with that language's keywords, canonical + hreflang, Open Graph
// and Twitter cards (the image comes from each route's opengraph-image).

import type { Metadata } from "next";
import { LANDING_COPY, SITE_URL, type LandingLocale } from "./copy";

const OG_LOCALE: Record<LandingLocale, string> = { en: "en_US", ro: "ro_RO", de: "de_DE" };

export const LANGUAGE_ALTERNATES = {
  en: `${SITE_URL}/`,
  ro: `${SITE_URL}/ro`,
  de: `${SITE_URL}/de`,
  "x-default": `${SITE_URL}/`,
};

export function landingMetadata(locale: LandingLocale): Metadata {
  const c = LANDING_COPY[locale];
  const url = `${SITE_URL}${c.path === "/" ? "/" : c.path}`;
  return {
    title: { absolute: c.meta.title },
    description: c.meta.description,
    alternates: { canonical: url, languages: LANGUAGE_ALTERNATES },
    openGraph: {
      type: "website",
      url,
      siteName: "GED — Get Expiration Date",
      locale: OG_LOCALE[locale],
      alternateLocale: Object.values(OG_LOCALE).filter((l) => l !== OG_LOCALE[locale]),
      title: c.meta.title,
      description: c.meta.description,
    },
    twitter: { card: "summary_large_image", title: c.meta.title, description: c.meta.description },
    robots: { index: true, follow: true },
  };
}

/** The free check's placeholder pages: reachable, linked, but not indexed until the tool exists. */
export function checkSoonMetadata(locale: LandingLocale): Metadata {
  const c = LANDING_COPY[locale];
  return {
    title: { absolute: c.soon.title },
    description: c.check.lede,
    robots: { index: false, follow: true },
  };
}
