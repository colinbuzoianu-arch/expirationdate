// "Restant de 5 zile" / "Peste 8 zile" / "Valabil" — the traffic light in
// words. The number of days goes through Intl.PluralRules, so Romanian gets
// "1 zi", "5 zile" and "20 de zile" from the same call site.

import type { Locale } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";
import type { Status } from "@/lib/domain/status";

export type Translate = (key: string, vars?: Record<string, string | number>) => string;

export function statusChipLabel(
  status: Status,
  days: number,
  locale: Locale,
  t: Translate
): string {
  if (status === "valid") return t("chip.valid");
  if (status === "overdue") return plural(t, locale, "chip.overdueDays", Math.abs(days));
  if (days === 0) return t("chip.today");
  return plural(t, locale, "chip.soonDays", days);
}

export function StatusChip({
  status,
  days,
  locale,
  t,
}: {
  status: Status;
  days: number;
  locale: Locale;
  t: Translate;
}) {
  return <span className={`chip-st c-${status}`}>{statusChipLabel(status, days, locale, t)}</span>;
}
