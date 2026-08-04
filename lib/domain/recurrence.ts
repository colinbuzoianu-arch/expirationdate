export interface Duration {
  years: number;
  months: number;
  days: number;
}

const ISO_DURATION = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?$/;

/**
 * Parses a small subset of ISO-8601 durations: whole years/months/days only
 * ("P1Y", "P6M", "P3Y", "P90D", "P1Y6M", ...). Throws on anything malformed —
 * a silently-returned all-zero duration would mean an obligation that
 * "renews" to the same date forever, which is worse than a crash.
 */
export function parseIsoDuration(input: string): Duration {
  const match = ISO_DURATION.exec(input);
  if (!match || (!match[1] && !match[2] && !match[3])) {
    throw new Error(`Malformed recurrence duration: "${input}"`);
  }

  return {
    years: match[1] ? parseInt(match[1], 10) : 0,
    months: match[2] ? parseInt(match[2], 10) : 0,
    days: match[3] ? parseInt(match[3], 10) : 0,
  };
}

/** The next `validUntil`, given the current one and a recurrence duration. */
export function nextCycle(validUntil: Date, recurrence: string): Date {
  const { years, months, days } = parseIsoDuration(recurrence);
  const next = new Date(validUntil.getTime());
  next.setUTCFullYear(next.getUTCFullYear() + years);
  next.setUTCMonth(next.getUTCMonth() + months);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

/**
 * The only place an ISO-8601 duration string should ever meet the UI. Forms
 * show the label; nothing downstream of a <select> should ever see "P1Y".
 */
export const RECURRENCE_OPTIONS: { value: string | ""; label: string }[] = [
  { value: "P1Y", label: "Annually" },
  { value: "P2Y", label: "Every 2 years" },
  { value: "P3Y", label: "Every 3 years" },
  { value: "P6M", label: "Every 6 months" },
  { value: "P90D", label: "Every 90 days" },
  { value: "", label: "One-off (no recurrence)" },
];

export function recurrenceLabel(recurrence: string | null): string {
  if (!recurrence) return "One-off";
  return RECURRENCE_OPTIONS.find((o) => o.value === recurrence)?.label ?? recurrence;
}
