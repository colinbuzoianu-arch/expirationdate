// Month-grid arithmetic for the in-app calendar. Pure, all in UTC calendar
// days (validUntil is stored as a date at UTC midnight), weeks start on
// Monday as everywhere in Romania and the DACH region.

export interface MonthRef {
  year: number;
  /** 1–12 */
  month: number;
}

const DAY = 86_400_000;

/** "2027-01" → {2027, 1}; anything else → null. */
export function parseMonth(value: string | undefined): MonthRef | null {
  const m = value?.match(/^(\d{4})-(\d{2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || year < 2000 || year > 2100) return null;
  return { year, month };
}

export function monthKey(ref: MonthRef): string {
  return `${ref.year}-${String(ref.month).padStart(2, "0")}`;
}

export function shiftMonth(ref: MonthRef, by: number): MonthRef {
  const zero = ref.year * 12 + (ref.month - 1) + by;
  return { year: Math.floor(zero / 12), month: (zero % 12) + 1 };
}

export function monthOf(d: Date): MonthRef {
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

/** First day of the month and first day of the next, for a validUntil range query. */
export function monthRange(ref: MonthRef): { from: Date; to: Date } {
  return {
    from: new Date(Date.UTC(ref.year, ref.month - 1, 1)),
    to: new Date(Date.UTC(ref.year, ref.month, 1)),
  };
}

/** The days the grid shows: from the Monday on/before the 1st to the Sunday on/after the last. */
export function gridDays(ref: MonthRef): Date[] {
  const { from, to } = monthRange(ref);
  const lead = (from.getUTCDay() + 6) % 7; // Mon=0 … Sun=6
  const start = from.getTime() - lead * DAY;
  const last = to.getTime() - DAY;
  const trail = 6 - ((new Date(last).getUTCDay() + 6) % 7);
  const end = last + trail * DAY;
  const days: Date[] = [];
  for (let t = start; t <= end; t += DAY) days.push(new Date(t));
  return days;
}

export function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}
