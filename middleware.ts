import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

import {
  DEFAULT_SITE_LOCALE,
  LOCALE_COOKIE,
  detectSiteLocale,
  sandboxLocaleOf,
  PAGE_LANG_HEADER,
  type SiteLocale,
} from "@/lib/i18n/detect";

// English has no path prefix (it lives at "/"); only "ro" and "de" are
// prefixed routes — see app/ro and app/de. The detection rule itself (cookie,
// then IP country, then English) lives in lib/i18n/detect.ts.

// The response at "/" depends on who is asking, so no shared cache may keep it.
const PER_VISITOR = "private, no-store";

/**
 * The visitor's country. On Vercel that's the x-vercel-ip-country header. Outside
 * production (local dev, preview deploys) ?geo=RO|DE|US simulates one, so the
 * redirect can be tested without a VPN; production ignores the parameter.
 */
function visitorCountry(req: NextRequest): string | null {
  if (process.env.VERCEL_ENV !== "production") {
    const simulated = req.nextUrl.searchParams.get("geo");
    if (simulated) return simulated;
  }
  return req.headers.get("x-vercel-ip-country");
}

// The app, not the marketing site. None of these have a localized variant —
// see the "/" branch below for why they must never pass through the locale
// redirect.
const PROTECTED_PREFIXES = ["/dashboard", "/onboarding"];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
}

/**
 * The language of the page being served, for <html lang> in the root layout
 * (search engines and screen readers read it from the HTML, before any JS).
 * Only the marketing site and the sandboxes have a language in their path.
 */
function pageLangOf(pathname: string): SiteLocale | null {
  const sandbox = sandboxLocaleOf(pathname);
  if (sandbox) return sandbox;
  if (pathname === "/ro" || pathname.startsWith("/ro/")) return "ro";
  if (pathname === "/de" || pathname.startsWith("/de/")) return "de";
  if (pathname === "/" || pathname === "/safety-obligations-check") return "en";
  return null;
}

/** NextResponse.next() that tells the layout which language this page is in. */
function nextWithLang(req: NextRequest, lang: SiteLocale): NextResponse {
  const headers = new Headers(req.headers);
  headers.set(PAGE_LANG_HEADER, lang);
  return NextResponse.next({ request: { headers } });
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Only the bare landing page ("/") has no locale yet and is a candidate
  // for auto-selection. /ro and /de are explicit locale URLs and must be
  // respected as-is (no redirect, cookie untouched). Every other route
  // (e.g. /dashboard) has no localized variant, so it's left alone too —
  // redirecting it to /ro/dashboard or /de/dashboard would 404.
  // Opening a sandbox is choosing its language: remember it as the site's
  // language too, exactly as the landing pages' switcher would. Switching
  // RO · DE · EN inside the sandbox is just a link to another sandbox, so it
  // updates the choice the same way. "Back to site" and the next visit to "/"
  // then land on the language the visitor was just using. The sandbox needs
  // no session, so this returns before the Supabase refresh below.
  const sandboxLocale = sandboxLocaleOf(pathname);
  if (sandboxLocale) {
    const res = nextWithLang(req, sandboxLocale);
    if (req.cookies.get(LOCALE_COOKIE)?.value !== sandboxLocale) {
      res.cookies.set(LOCALE_COOKIE, sandboxLocale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }
    return res;
  }

  if (pathname === "/") {
    const locale = detectSiteLocale({
      cookie: req.cookies.get(LOCALE_COOKIE)?.value,
      country: visitorCountry(req),
    });

    if (locale === DEFAULT_SITE_LOCALE) {
      const res = nextWithLang(req, "en"); // en stays at "/"
      res.headers.set("Cache-Control", PER_VISITOR);
      return res;
    }

    const url = req.nextUrl.clone();
    url.pathname = `/${locale}`;
    url.searchParams.delete("geo");
    const res = NextResponse.redirect(url); // 307 — the target is per-visitor
    res.headers.set("Cache-Control", PER_VISITOR);
    return res;
  }

  // The other marketing pages (/ro, /de, the free check): explicit language
  // in the URL, no session needed.
  const lang = pageLangOf(pathname);
  if (lang) return nextWithLang(req, lang);

  // Everything else: refresh the Supabase session, then gate the app routes.
  const { response, user } = await updateSession(req);

  if (isProtected(pathname) && !user) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname === "/login" && user) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/onboarding",
    "/login",
    "/auth/:path*",
    "/sandbox",
    "/sandbox/:path*",
    "/de/sandbox",
    "/de/sandbox/:path*",
    "/en/sandbox",
    "/en/sandbox/:path*",
    "/ro",
    "/ro/:path*",
    "/de",
    "/de/:path*",
    "/safety-obligations-check",
  ],
};
