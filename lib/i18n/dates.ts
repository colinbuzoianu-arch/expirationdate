// Display dates. lib/domain/format.ts stays ISO-UTC and keeps serving CSV,
// the PDF report and anything machine-readable; what a person reads on a
// screen is formatted here, per the tenant's language: dd.mm.yyyy for RO and
// DE, dd MMM yyyy for EN, and a long weekday line at the top of "Today".
//
// Everything below formats in UTC. Obligation dates are stored as UTC
// midnight, so formatting them in a server-local timezone would shift
// 10.12.2026 by a day depending on where the request was served.

import type { Locale } from "./index";
import { LOCALE_TAG } from "./plural";

function utcParts(d: Date): { day: string; month: string; year: string } {
  return {
    day: String(d.getUTCDate()).padStart(2, "0"),
    month: String(d.getUTCMonth() + 1).padStart(2, "0"),
    year: String(d.getUTCFullYear()),
  };
}

const FORMATTERS = new Map<string, Intl.DateTimeFormat>();

function formatter(locale: Locale, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let f = FORMATTERS.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(LOCALE_TAG[locale], { timeZone: "UTC", ...options });
    FORMATTERS.set(key, f);
  }
  return f;
}

/** The mono data date in a table cell or a card: 10.12.2026 / 10 Dec 2026. */
export function formatDataDate(d: Date, locale: Locale): string {
  const { day, month, year } = utcParts(d);
  if (locale === "en") {
    return `${day} ${formatter("en", { month: "short" }).format(d)} ${year}`;
  }
  return `${day}.${month}.${year}`;
}

/** "Joi · 10 dec. 2026" — the line above the greeting on "Today". */
export function formatHeaderDate(d: Date, locale: Locale): string {
  const weekday = formatter(locale, { weekday: "long" }).format(d);
  const date = formatter(locale, { day: "numeric", month: "short", year: "numeric" }).format(d);
  return `${weekday.charAt(0).toLocaleUpperCase(LOCALE_TAG[locale])}${weekday.slice(1)} · ${date}`;
}

/** "dec." / "Dez." / "Dec" — the month ticks under the 90-day strip. */
export function formatMonthShort(d: Date, locale: Locale): string {
  return formatter(locale, { month: "short" }).format(d);
}

/** 24-hour clock, for the alert-schedule line. */
export function formatTime(d: Date, locale: Locale): string {
  return formatter(locale, { hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

/** Weekday, short — the relative stamps in the activity feed. */
export function formatWeekdayShort(d: Date, locale: Locale): string {
  return formatter(locale, { weekday: "short" }).format(d);
}

export type GreetingKey =
  | "today.greetingMorning"
  | "today.greetingDay"
  | "today.greetingEvening";

/**
 * Time of day in UTC. The Tenant model has no timezone column yet, and the
 * two live markets (RO, DE) sit one or two hours ahead — close enough that
 * a greeting never lands on the wrong side of a mealtime. A tz column is the
 * seam if that ever stops being true.
 */
export function greetingKey(now: Date): GreetingKey {
  const hour = now.getUTCHours();
  if (hour < 12) return "today.greetingMorning";
  if (hour < 18) return "today.greetingDay";
  return "today.greetingEvening";
}

type Translate = (key: string, vars?: Record<string, string | number>) => string;

/**
 * "azi 15:42" today, "ieri 15:42" yesterday, "Mar 09:10" inside the last
 * week, the plain data date before that.
 */
export function relativeStamp(d: Date, now: Date, locale: Locale, t: Translate): string {
  const dayMs = 86_400_000;
  const startOf = (x: Date) => Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate());
  const days = Math.round((startOf(now) - startOf(d)) / dayMs);
  const time = formatTime(d, locale);

  if (days <= 0) return t("time.todayAt", { time });
  if (days === 1) return t("time.yesterdayAt", { time });
  if (days < 7) return `${formatWeekdayShort(d, locale)} ${time}`;
  return formatDataDate(d, locale);
}

/**
 * The alert cron runs on a UTC schedule (see vercel.json), but "next alerts
 * at 07:00" would read as wrong to a manager in Bucharest whose inbox gets
 * them at 09:00. There is no Tenant.timezone column yet, so the UI language
 * stands in for one: the two live markets each have a single timezone.
 */
const ZONE: Record<Locale, string> = {
  ro: "Europe/Bucharest",
  de: "Europe/Berlin",
  en: "UTC",
};

export function formatZonedTime(d: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], {
    timeZone: ZONE[locale],
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

/** "2026-12-11" as seen in the tenant's zone — for "is that tomorrow?". */
export function zonedDayKey(d: Date, locale: Locale): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE[locale],
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
