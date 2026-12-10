// Plurals through Intl.PluralRules, never `count + " days"`. Romanian has
// three forms where English and German have two — "1 zi", "5 zile", "20 de
// zile" — so the key space is always .one/.few/.other and the language
// decides which one a given number selects. Any form Intl returns that we
// don't key (zero, two, many) falls back to .other rather than rendering a
// raw key.

import type { Locale } from "./index";

export const LOCALE_TAG: Record<Locale, string> = {
  ro: "ro-RO",
  de: "de-DE",
  en: "en-GB",
};

export type PluralForm = "one" | "few" | "other";

const KEYED: ReadonlySet<string> = new Set(["one", "few", "other"]);

const CACHE = new Map<Locale, Intl.PluralRules>();

function rulesFor(locale: Locale): Intl.PluralRules {
  let rules = CACHE.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(LOCALE_TAG[locale]);
    CACHE.set(locale, rules);
  }
  return rules;
}

export function pluralForm(locale: Locale, count: number): PluralForm {
  const form = rulesFor(locale).select(count);
  return (KEYED.has(form) ? form : "other") as PluralForm;
}

type Translate = (key: string, vars?: Record<string, string | number>) => string;

/**
 * plural(t, "ro", "count.days", 20) → "20 de zile".
 * Extra vars are passed through, so a template can interpolate more than
 * the count ("{count} expiră în următoarele {days}").
 */
export function plural(
  t: Translate,
  locale: Locale,
  baseKey: string,
  count: number,
  vars?: Record<string, string | number>
): string {
  return t(`${baseKey}.${pluralForm(locale, count)}`, { count, ...vars });
}
