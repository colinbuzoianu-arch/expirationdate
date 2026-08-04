export type Status = "valid" | "soon" | "overdue";

function toUtcMidnight(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Status is a pure function of (validUntil, now, tenant threshold) — never a
 * stored column. Dates are compared as whole UTC days, not timestamps: an
 * obligation expiring today at any hour is "soon" today and "overdue"
 * tomorrow, never overdue at 00:01 because `now` carries a time-of-day past
 * midnight in some timezone.
 */
export function deriveStatus(
  validUntil: Date,
  now: Date,
  expiringSoonDays: number
): Status {
  const diffDays = daysUntil(validUntil, now);

  if (diffDays < 0) return "overdue";
  if (diffDays <= expiringSoonDays) return "soon";
  return "valid";
}

/** Whole UTC days between now and validUntil — negative once overdue. */
export function daysUntil(validUntil: Date, now: Date): number {
  return Math.round((toUtcMidnight(validUntil) - toUtcMidnight(now)) / 86_400_000);
}

/**
 * The inverse of deriveStatus, shaped for `where: { validUntil: ... }` so
 * Postgres can use the (tenantId, validUntil) index instead of the app
 * loading every row and filtering in JS.
 */
export function statusDateRange(
  status: Status,
  now: Date,
  expiringSoonDays: number
): { lt?: Date; gte?: Date; lte?: Date } {
  const todayUtc = new Date(toUtcMidnight(now));
  const soonUpperExclusive = new Date(
    todayUtc.getTime() + (expiringSoonDays + 1) * 86_400_000
  );

  switch (status) {
    case "overdue":
      return { lt: todayUtc };
    case "soon":
      return { gte: todayUtc, lt: soonUpperExclusive };
    case "valid":
      return { gte: soonUpperExclusive };
  }
}
