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
 * `labelKey` is an i18n key (lib/i18n/*), not display text — resolve it
 * through a translator, never render it raw.
 */
export const RECURRENCE_OPTIONS: { value: string | ""; labelKey: string }[] = [
  { value: "P1Y", labelKey: "recurrence.P1Y" },
  { value: "P2Y", labelKey: "recurrence.P2Y" },
  { value: "P3Y", labelKey: "recurrence.P3Y" },
  { value: "P6M", labelKey: "recurrence.P6M" },
  { value: "P90D", labelKey: "recurrence.P90D" },
  { value: "", labelKey: "recurrence.none" },
];

/** Cycles the catalogue uses that aren't offered in the picker; they still need a label. */
const EXTRA_LABELS = ["P3M", "P4Y", "P5Y", "P8Y", "P10Y"];

export function recurrenceLabel(recurrence: string | null, t: (key: string) => string): string {
  if (!recurrence) return t("recurrence.none");
  const labelKey =
    RECURRENCE_OPTIONS.find((o) => o.value === recurrence)?.labelKey ??
    (EXTRA_LABELS.includes(recurrence) ? `recurrence.${recurrence}` : undefined);
  return labelKey ? t(labelKey) : recurrence;
}
