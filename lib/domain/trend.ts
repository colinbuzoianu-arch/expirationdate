// The compliance trend under the ring on "Azi": "Față de 68% acum 30 de zile".
// The score is the share of obligations in the green, recorded once a day per
// tenant by the alerts cron (see lib/data/snapshots.ts). This module is the
// pure part: which past day to compare with, and on which calendar day a
// snapshot belongs.

export const TREND_TIME_ZONE = "Europe/Bucharest";
/** Compare with about a month ago… */
export const TREND_TARGET_DAYS = 30;
/** …but say something as soon as there is a week of history. */
export const TREND_MIN_DAYS = 7;

export interface ScoreSnapshot {
  /** Calendar day in Romanian time, "YYYY-MM-DD". */
  day: string;
  percent: number;
}

export interface TrendBaseline {
  fromPercent: number;
  daysAgo: number;
}

/** "YYYY-MM-DD" for the Romanian calendar date of `now` — one snapshot per such day. */
export function snapshotDay(now: Date): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TREND_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function dayNumber(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

/**
 * The snapshot closest to 30 days ago; if there is no history that long,
 * the oldest one that is at least a week old; with less than a week, null —
 * a "trend" over two days is noise, not information.
 */
export function pickBaseline(snapshots: ScoreSnapshot[], now: Date): TrendBaseline | null {
  const today = dayNumber(snapshotDay(now));
  const aged = snapshots
    .map((s) => ({ ...s, age: today - dayNumber(s.day) }))
    .filter((s) => s.age >= TREND_MIN_DAYS);
  if (aged.length === 0) return null;

  const best = aged.reduce((a, b) => {
    const da = Math.abs(a.age - TREND_TARGET_DAYS);
    const db = Math.abs(b.age - TREND_TARGET_DAYS);
    if (da !== db) return da < db ? a : b;
    return a.age >= b.age ? a : b; // tie: the older one
  });
  return { fromPercent: best.percent, daysAgo: best.age };
}

export type TrendDirection = "up" | "down" | "same";

export function trendDirection(current: number, from: number): TrendDirection {
  if (current > from) return "up";
  if (current < from) return "down";
  return "same";
}
