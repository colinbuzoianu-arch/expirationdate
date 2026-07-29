import { NextRequest, NextResponse } from "next/server";

// Locales this middleware knows how to detect. English has no path prefix
// (it lives at "/"); only "ro" and "de" are prefixed routes — see app/ro
// and app/de. If a fully-prefixed /en, /ro, /de structure is adopted later,
// swap the redirect target below back to `/${locale}` unconditionally.
const LOCALES = ["en", "ro", "de"] as const;
type Locale = (typeof LOCALES)[number];
const DEFAULT: Locale = "en";
const COOKIE = "NEXT_LOCALE";

const COUNTRY_TO_LOCALE: Record<string, Locale> = {
  RO: "ro",
  DE: "de",
  AT: "de",
  CH: "de",
};

function isLocale(v: string | undefined | null): v is Locale {
  return !!v && (LOCALES as readonly string[]).includes(v);
}

function fromAcceptLanguage(header: string | null): Locale | null {
  if (!header) return null;
  // "de-DE,de;q=0.9,en;q=0.8" -> first base lang we support, respecting q-order
  const ordered = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.slice(0, 2).toLowerCase(), q: q ? parseFloat(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { lang } of ordered) if (isLocale(lang)) return lang;
  return null;
}

function detectLocale(req: NextRequest): Locale {
  const cookie = req.cookies.get(COOKIE)?.value; // 1. explicit choice, always wins
  if (isLocale(cookie)) return cookie;

  const country = req.headers.get("x-vercel-ip-country")?.toUpperCase(); // 2. geo
  if (country && COUNTRY_TO_LOCALE[country]) return COUNTRY_TO_LOCALE[country];

  const al = fromAcceptLanguage(req.headers.get("accept-language")); // 3. browser
  if (al) return al;

  return DEFAULT; // 4. fallback
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Only the bare landing page ("/") has no locale yet and is a candidate
  // for auto-selection. /ro and /de are explicit locale URLs and must be
  // respected as-is (no redirect, cookie untouched). Every other route
  // (e.g. /dashboard) has no localized variant, so it's left alone too —
  // redirecting it to /ro/dashboard or /de/dashboard would 404.
  if (pathname !== "/") return NextResponse.next();

  const locale = detectLocale(req);
  if (locale === DEFAULT) return NextResponse.next(); // en stays at "/"

  const url = req.nextUrl.clone();
  url.pathname = `/${locale}`;
  return NextResponse.redirect(url); // 307 (default) — never cache, target is per-visitor
}

export const config = {
  matcher: "/",
};
