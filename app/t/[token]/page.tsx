// The page a printed QR tag opens. Public: no login, no app. Shows one
// thing's status and dates, read live from the register, in the language of
// whoever scanned it (their site language, else their country, else the
// company's). Never indexed.

import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { getPublicTagStatus } from "@/lib/data/tags";
import { deriveStatus } from "@/lib/domain/status";
import { createTranslator, type Locale } from "@/lib/i18n";
import { LOCALE_COOKIE, isSiteLocale, localeForCountry, COUNTRY_TO_LOCALE } from "@/lib/i18n/detect";
import { verifyTagToken } from "@/lib/tags/token";
import { TagNotFound, TagStatusCard } from "@/components/app/TagStatusCard";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return { title: createTranslator(visitorLocale(null))("tag.public.metaTitle"), robots: { index: false, follow: false } };
}

function visitorLocale(companyCountry: string | null): Locale {
  const cookie = cookies().get(LOCALE_COOKIE)?.value;
  if (isSiteLocale(cookie)) return cookie;
  const country = headers().get("x-vercel-ip-country");
  if (country && COUNTRY_TO_LOCALE[country.toUpperCase()]) return localeForCountry(country);
  if (companyCountry && COUNTRY_TO_LOCALE[companyCountry.toUpperCase()]) return localeForCountry(companyCountry);
  return "en";
}

const CTA: Record<Locale, string> = { ro: "/ro", de: "/de", en: "/" };

export default async function TagPage({ params }: { params: { token: string } }) {
  const id = verifyTagToken(decodeURIComponent(params.token));
  const o = id ? await getPublicTagStatus(id) : null;

  if (!o) {
    const locale = visitorLocale(null);
    return <TagNotFound locale={locale} ctaHref={CTA[locale]} />;
  }

  const locale = visitorLocale(o.country);
  const now = new Date();
  return (
    <TagStatusCard
      locale={locale}
      status={deriveStatus(o.validUntil, now, o.expiringSoonDays)}
      title={o.title}
      subjectLabel={o.subjectLabel}
      place={o.place}
      validUntil={o.validUntil}
      tenantName={o.tenantName}
      now={now}
      ctaHref={CTA[locale]}
    />
  );
}
