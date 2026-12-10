// Row → view model, once. Both /dashboard (Prisma rows) and the sandboxes
// (store rows) map into lib/domain/today.ts's ObligationRow and then come
// through here, so the "Instruiri · Hala 2 · A. Munteanu" line is assembled
// in exactly one place and can't read differently in the sales demo than it
// does in the product.

import { categoryForType } from "@/lib/domain/categories";
import type { ActionItem, ObligationRow } from "@/lib/domain/today";
import { daysUntil, deriveStatus } from "@/lib/domain/status";
import { formatDataDate } from "@/lib/i18n/dates";
import type { Locale } from "@/lib/i18n";
import type { ActionRowVM } from "./NeedsAction";
import type { RegisterRowVM } from "./RegisterRows";
import type { Translate } from "./StatusChip";

export interface VmOptions {
  locale: Locale;
  t: Translate;
  /** Where an obligation's detail page lives in this app. */
  hrefFor: (id: string) => string;
  /** Shown when an obligation has no owner — "Unassigned". */
  unassignedLabel: string;
  /** Shown in place of a missing site or area. */
  placeholder?: string;
}

function join(parts: (string | null | undefined)[]): string {
  return parts.filter((p): p is string => !!p && p.length > 0).join(" · ");
}

function categoryLabel(row: ObligationRow, t: Translate): string {
  return t(`category.${categoryForType(row.type)}`);
}

export function actionRowVM(item: ActionItem, options: VmOptions): ActionRowVM {
  const { row } = item;
  return {
    id: row.id,
    href: options.hrefFor(row.id),
    title: row.title,
    meta: join([
      categoryLabel(row, options.t),
      row.area ?? row.siteName,
      row.ownerLabel ?? options.unassignedLabel,
    ]),
    date: formatDataDate(row.validUntil, options.locale),
    type: row.type,
    status: item.status,
    days: item.days,
    recurring: !!row.recurrence,
  };
}

export function registerRowVM(
  row: ObligationRow,
  now: Date,
  expiringSoonDays: number,
  options: VmOptions
): RegisterRowVM {
  const dash = options.placeholder ?? "—";
  return {
    id: row.id,
    href: options.hrefFor(row.id),
    title: row.title,
    subtitle: join([categoryLabel(row, options.t), row.legalBasis]),
    site: row.siteName ?? row.area ?? dash,
    owner: row.ownerLabel ?? options.unassignedLabel,
    date: formatDataDate(row.validUntil, options.locale),
    type: row.type,
    status: deriveStatus(row.validUntil, now, expiringSoonDays),
    days: daysUntil(row.validUntil, now),
    evidenceCount: row.evidenceCount,
  };
}
