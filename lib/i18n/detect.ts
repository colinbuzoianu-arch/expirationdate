// Which language a first-time visitor to "/" should land on. Pure functions so
// the rule can be unit-tested without a request object; middleware.ts only
// pulls the two inputs (cookie, IP country) out of the request.
//
// The rule, in order:
//   1. An explicit choice (the ged_lang cookie, set ONLY by a click on the
//      RO · DE · EN switcher) always wins, in both directions — a Romanian
//      visitor who picked English keeps English. Opening a sandbox does not
//      count as a choice.
//   2. Otherwise the IP country: Romania → ro; DACH (DE, AT, CH, LI) → de.
//   3. Everyone else — and unknown country — gets English. The browser's
//      Accept-Language is deliberately NOT consulted: a visitor in the US with a
//      German phone should still see the English site.
//
// Kept free of the translation tables (lib/i18n/index.ts) because middleware
// runs on the edge and shouldn't bundle every string in three languages.

export type SiteLocale = "en" | "ro" | "de";

export const SITE_LOCALES = ["en", "ro", "de"] as const satisfies readonly SiteLocale[];
export const DEFAULT_SITE_LOCALE: SiteLocale = "en";
// Renamed from NEXT_LOCALE (Dec 2026): that cookie was also written by
// sandbox visits, so many visitors carried a "choice" they never made. The
// new name drops them all back to location until they click the switcher.
export const LOCALE_COOKIE = "ged_lang";

export const COUNTRY_TO_LOCALE: Readonly<Record<string, SiteLocale>> = {
  RO: "ro",
  DE: "de",
  AT: "de",
  CH: "de",
  LI: "de",
};

export function isSiteLocale(v: string | null | undefined): v is SiteLocale {
  return !!v && (SITE_LOCALES as readonly string[]).includes(v);
}

export function localeForCountry(country: string | null | undefined): SiteLocale {
  if (!country) return DEFAULT_SITE_LOCALE;
  return COUNTRY_TO_LOCALE[country.trim().toUpperCase()] ?? DEFAULT_SITE_LOCALE;
}

export function detectSiteLocale(input: {
  cookie?: string | null;
  country?: string | null;
}): SiteLocale {
  if (isSiteLocale(input.cookie)) return input.cookie;
  return localeForCountry(input.country);
}

/**
 * Which sandbox a path belongs to: /sandbox… is Romanian (live outreach links
 * point there), /de/sandbox… German, /en/sandbox… English; anything else null.
 * Used by the middleware to serve the sandbox page in its language.
 */
export function sandboxLocaleOf(pathname: string): SiteLocale | null {
  const under = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  if (under("/sandbox")) return "ro";
  if (under("/de/sandbox")) return "de";
  if (under("/en/sandbox")) return "en";
  return null;
}

/** Request header the middleware sets so the root layout can write <html lang>. */
export const PAGE_LANG_HEADER = "x-ged-page-lang";
