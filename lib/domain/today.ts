// The arithmetic behind the "Today" screen. Pure functions over a plain row
// shape, so /dashboard can feed them Prisma rows and the sandbox can feed
// them store rows and both get the same numbers — there is no second
// implementation of "what needs me today" to drift.

import type { ObligationType } from "@prisma/client";
import { daysUntil, deriveStatus, type Status } from "./status";

/** What every view needs about an obligation, and nothing more. */
export interface ObligationRow {
  id: string;
  title: string;
  type: ObligationType;
  subjectLabel: string;
  area: string | null;
  siteName: string | null;
  ownerLabel: string | null;
  legalBasis: string | null;
  validFrom: Date | null;
  validUntil: Date;
  /** ISO-8601 duration, or null for a one-off — a one-off can't be renewed
   *  in one click, because there is no next date to compute. */
  recurrence: string | null;
  evidenceCount: number;
}

export interface StatusCounts {
  valid: number;
  soon: number;
  overdue: number;
  total: number;
  /** valid ÷ total, rounded — the number in the middle of the ring. */
  percentValid: number;
}

export function countStatuses(
  rows: readonly { validUntil: Date }[],
  now: Date,
  expiringSoonDays: number
): StatusCounts {
  return fromCounts(
    rows.reduce(
      (acc, row) => {
        acc[deriveStatus(row.validUntil, now, expiringSoonDays)] += 1;
        return acc;
      },
      { valid: 0, soon: 0, overdue: 0 }
    )
  );
}

/** For /dashboard, where the three counts come back from indexed count() calls. */
export function fromCounts(counts: { valid: number; soon: number; overdue: number }): StatusCounts {
  const total = counts.valid + counts.soon + counts.overdue;
  return {
    ...counts,
    total,
    percentValid: total === 0 ? 0 : Math.round((counts.valid / total) * 100),
  };
}

export interface ActionItem<T extends ObligationRow = ObligationRow> {
  row: T;
  status: Exclude<Status, "valid">;
  /** Negative once overdue, as everywhere else in the domain. */
  days: number;
}

/**
 * Everything overdue or expiring soon, soonest first — so the oldest lapse
 * leads and the list reads as a queue, not a report.
 */
export function needsAction<T extends ObligationRow>(
  rows: readonly T[],
  now: Date,
  expiringSoonDays: number
): ActionItem<T>[] {
  return rows
    .map((row) => ({
      row,
      status: deriveStatus(row.validUntil, now, expiringSoonDays),
      days: daysUntil(row.validUntil, now),
    }))
    .filter((item): item is ActionItem<T> => item.status !== "valid")
    .sort((a, b) => a.days - b.days || a.row.title.localeCompare(b.row.title));
}

export interface WeekBucket {
  /** UTC midnight of the Monday-agnostic week start: today + 7·index. */
  start: Date;
  index: number;
  overdue: number;
  soon: number;
  later: number;
  total: number;
}

export const HORIZON_WEEKS = 13;

/**
 * 13 weekly buckets from today — a quarter, which is as far ahead as a
 * renewal plan is worth looking. Anything already overdue lands in week 1
 * (it still needs doing this week), and anything past the horizon is simply
 * not shown; no new table, just validUntil.
 */
export function horizonWeeks(
  rows: readonly { validUntil: Date }[],
  now: Date,
  expiringSoonDays: number,
  weeks: number = HORIZON_WEEKS
): WeekBucket[] {
  const dayMs = 86_400_000;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  const buckets: WeekBucket[] = Array.from({ length: weeks }, (_, index) => ({
    start: new Date(today + index * 7 * dayMs),
    index,
    overdue: 0,
    soon: 0,
    later: 0,
    total: 0,
  }));

  for (const row of rows) {
    const days = daysUntil(row.validUntil, now);
    if (days >= weeks * 7) continue;

    const bucket = buckets[days < 0 ? 0 : Math.floor(days / 7)];
    if (days < 0) bucket.overdue += 1;
    else if (days <= expiringSoonDays) bucket.soon += 1;
    else bucket.later += 1;
    bucket.total += 1;
  }

  return buckets;
}

/** The one week worth calling out in a sentence — only if it's genuinely busy. */
export function busiestWeek(buckets: readonly WeekBucket[], minimum = 3): WeekBucket | null {
  let best: WeekBucket | null = null;
  for (const bucket of buckets) {
    if (bucket.total >= minimum && (!best || bucket.total > best.total)) best = bucket;
  }
  return best;
}

/**
 * vercel.json runs /api/cron/alerts at 07:00 UTC daily. The dashboard tells
 * people when their next reminder email goes out, so it has to agree with
 * that schedule — if the cron expression moves, this constant moves with it.
 */
export const ALERTS_CRON_UTC_HOUR = 7;

export function nextAlertRun(now: Date): Date {
  const todayRun = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    ALERTS_CRON_UTC_HOUR
  );
  return new Date(now.getTime() < todayRun ? todayRun : todayRun + 86_400_000);
}
