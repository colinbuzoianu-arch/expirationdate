// The locale-aware entry point. app.en.ts and app.de.ts hold the raw
// key→string maps; everything else (which language a given tenant sees,
// binding a t() to it) lives here, so adding a third language later is
// "translate the file + add one line to LOCALES", never a component change.

import { en, type I18nKey } from "./app.en";
import { de } from "./app.de";

export type Locale = "en" | "de";

const LOCALES: Record<Locale, Record<I18nKey, string>> = { en, de };

/**
 * Maps a tenant's `market` field to a UI language. Only DE and AT render
 * German today — AT has no tenants yet, but the schema.prisma comment on
 * Tenant.market already calls out exactly this case (Austrian company,
 * German UI, different legal catalogue), so it costs nothing to honour it
 * here now. Everything else (RO, CH, unset) falls back to English until a
 * Romanian dashboard translation exists — CH is genuinely multilingual and
 * has no demo tenant yet, so it isn't defaulted to German.
 */
export function resolveLocale(market: string | null | undefined): Locale {
  return market === "DE" || market === "AT" ? "de" : "en";
}

/**
 * Returns a t() bound to one language. Never a module-level singleton
 * selected by mutable global state — Next.js serves concurrent requests
 * for different tenants in the same process, so "the current locale" can
 * only ever be a value threaded through Ctx/props, never set-and-read off
 * a shared variable.
 */
export function createTranslator(locale: Locale) {
  const table = (LOCALES[locale] ?? en) as Record<string, string>;

  return function t(key: I18nKey | (string & {}), vars?: Record<string, string | number>): string {
    const template = table[key] ?? (en as Record<string, string>)[key] ?? key;
    if (!vars) return template;
    return Object.entries(vars).reduce((str, [k, v]) => str.replace(`{${k}}`, String(v)), template);
  };
}

export type { I18nKey } from "./app.en";
