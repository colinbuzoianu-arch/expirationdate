import { db } from "@/lib/db";
import type { Ctx } from "@/lib/auth/ctx";
import { daysUntil } from "@/lib/domain/status";

export type AlertType = "reminder_60" | "reminder_30" | "reminder_7" | "overdue" | "overdue_repeat";

export interface AlertCandidate {
  obligationId: string;
  tenantId: string;
  title: string;
  validUntil: Date;
  catalogueId: string | null;
  ownerEmail: string | null;
  fallbackEmail: string | null;
  daysUntilExpiry: number;
  alertType: AlertType;
}

const OVERDUE_REPEAT_INTERVAL_DAYS = 7;

/**
 * Ctx-less exception, same reasoning as resetMonthlyOcrUsage in tenants.ts:
 * the nightly alert run spans every tenant by definition, so there's no
 * single caller's Ctx this could be scoped to. Demo tenants and tenants with
 * alerts disabled are excluded by the query itself — the cron route doesn't
 * have to remember to filter them out.
 *
 * Dedup is scoped to (obligationId, type, validUntil) rather than just
 * (obligationId, type) — validUntil is stamped onto AlertLog at send time so
 * that renewing an obligation (same row, new validUntil) re-arms its
 * reminders for the new cycle, instead of the type-level history blocking
 * them forever after the first cycle ever fires.
 */
export async function findAlertCandidates(now: Date): Promise<AlertCandidate[]> {
  const tenants = await db.tenant.findMany({ where: { isDemo: false, alertsEnabled: true } });
  if (tenants.length === 0) return [];
  const tenantById = new Map(tenants.map((t) => [t.id, t]));

  const obligations = await db.obligation.findMany({
    where: { tenantId: { in: tenants.map((t) => t.id) } },
    include: { owner: true },
  });
  if (obligations.length === 0) return [];

  const logs = await db.alertLog.findMany({
    where: { obligationId: { in: obligations.map((o) => o.id) } },
  });
  const logsByObligation = new Map<string, typeof logs>();
  for (const log of logs) {
    const arr = logsByObligation.get(log.obligationId) ?? [];
    arr.push(log);
    logsByObligation.set(log.obligationId, arr);
  }

  const candidates: AlertCandidate[] = [];

  for (const o of obligations) {
    const tenant = tenantById.get(o.tenantId);
    if (!tenant) continue; // can't happen given the tenantId filter above, but keeps this loop total

    const days = daysUntil(o.validUntil, now);
    const logsThisCycle = (logsByObligation.get(o.id) ?? []).filter(
      (l) => l.validUntil.getTime() === o.validUntil.getTime()
    );

    let alertType: AlertType | null = null;

    if (days === 60 || days === 30 || days === 7) {
      const type = `reminder_${days}` as const;
      const alreadySent = logsThisCycle.some((l) => l.type === type);
      if (!alreadySent) alertType = type;
    } else if (days < 0) {
      const overdueLogs = logsThisCycle
        .filter((l) => l.type === "overdue" || l.type === "overdue_repeat")
        .sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
      const last = overdueLogs[0];
      if (!last) {
        alertType = "overdue";
      } else {
        const daysSinceLast = Math.floor((now.getTime() - last.sentAt.getTime()) / 86_400_000);
        if (daysSinceLast >= OVERDUE_REPEAT_INTERVAL_DAYS) alertType = "overdue_repeat";
      }
    }

    if (!alertType) continue;

    candidates.push({
      obligationId: o.id,
      tenantId: o.tenantId,
      title: o.title,
      validUntil: o.validUntil,
      catalogueId: o.catalogueId ?? null,
      ownerEmail: o.owner?.email ?? null,
      fallbackEmail: tenant.alertRecipient ?? null,
      daysUntilExpiry: days,
      alertType,
    });
  }

  return candidates;
}

/** Records a sent alert so the next run's dedup check sees it. Ctx-less for the same reason as findAlertCandidates. */
export async function recordAlertSent(
  candidate: AlertCandidate,
  sentTo: string,
  messageId: string | null
): Promise<void> {
  await db.alertLog.create({
    data: {
      obligationId: candidate.obligationId,
      tenantId: candidate.tenantId,
      type: candidate.alertType,
      validUntil: candidate.validUntil,
      sentTo,
      messageId,
    },
  });
}

/** Tenant-scoped read for the "Alert history" section on the obligation detail page. */
export async function listAlertLogForObligation(ctx: Ctx, obligationId: string) {
  return db.alertLog.findMany({
    where: { obligationId, tenantId: ctx.tenantId },
    orderBy: { sentAt: "desc" },
  });
}
