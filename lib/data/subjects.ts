// "Pe subiecte" — the register grouped by what each obligation is about: a
// person, a machine, a site, a chemical, a document. No table of its own:
// a subject is just the (subjectType, subjectLabel) pair every Obligation
// already carries, which keeps the one-entity rule intact.

import type { SubjectType } from "@prisma/client";
import { db } from "@/lib/db";
import type { Ctx } from "@/lib/auth/ctx";
import { daysUntil, deriveStatus, type Status } from "@/lib/domain/status";

export interface SubjectSummary {
  subjectType: SubjectType;
  label: string;
  count: number;
  /** The soonest validUntil — which is also the worst one. */
  nextDate: Date;
  /** Status of the soonest date: one overdue obligation makes the subject overdue. */
  status: Status;
  days: number;
}

export const SUBJECT_TYPE_ORDER: readonly SubjectType[] = [
  "PERSON",
  "ASSET",
  "SITE",
  "CHEMICAL",
  "DOCUMENT",
];

/**
 * One grouped query, tenant-scoped. Sorted worst-first inside each type, so
 * the subject that needs attention is the one you see.
 */
export async function listSubjects(ctx: Ctx, q?: string): Promise<SubjectSummary[]> {
  const now = new Date();
  const groups = await db.obligation.groupBy({
    by: ["subjectType", "subjectLabel"],
    where: {
      tenantId: ctx.tenantId,
      ...(q ? { subjectLabel: { contains: q, mode: "insensitive" as const } } : {}),
    },
    _count: { _all: true },
    _min: { validUntil: true },
  });

  return groups
    .filter((g) => g._min.validUntil !== null)
    .map((g) => {
      const nextDate = g._min.validUntil as Date;
      return {
        subjectType: g.subjectType,
        label: g.subjectLabel,
        count: g._count._all,
        nextDate,
        status: deriveStatus(nextDate, now, ctx.expiringSoonDays),
        days: daysUntil(nextDate, now),
      };
    })
    .sort(
      (a, b) =>
        SUBJECT_TYPE_ORDER.indexOf(a.subjectType) - SUBJECT_TYPE_ORDER.indexOf(b.subjectType) ||
        a.nextDate.getTime() - b.nextDate.getTime() ||
        a.label.localeCompare(b.label)
    );
}
