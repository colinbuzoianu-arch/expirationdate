// Daily compliance snapshots, one per tenant per Romanian calendar day.
//
// Stored as audit rows ("compliance.snapshot") rather than in a table of
// their own: it needs no migration, and a dated record of "on 12 December
// 75% of the register was in the green" is exactly the kind of thing an
// audit trail is for. The activity feed filters them out (lib/data/activity).

import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { Ctx } from "@/lib/auth/ctx";
import { statusDateRange } from "@/lib/domain/status";
import { snapshotDay, type ScoreSnapshot } from "@/lib/domain/trend";

export const SNAPSHOT_ACTION = "compliance.snapshot";
const SNAPSHOT_ENTITY = "ComplianceSnapshot";
const HISTORY_DAYS = 60;

function percentOf(valid: number, total: number): number {
  return total === 0 ? 0 : Math.round((valid / total) * 100);
}

/**
 * Ctx-less, like the alert run: it spans every tenant. Idempotent per day —
 * the entityId is "<tenantId>:<day>", so a retried cron writes nothing new.
 * Demo tenants are skipped: they are wiped and recreated every night.
 */
export async function recordComplianceSnapshots(now: Date): Promise<{ written: number }> {
  const day = snapshotDay(now);
  const tenants = await db.tenant.findMany({ where: { isDemo: false }, select: { id: true, expiringSoonDays: true } });

  let written = 0;
  for (const tenant of tenants) {
    const entityId = `${tenant.id}:${day}`;
    const exists = await db.auditLog.findFirst({
      where: { tenantId: tenant.id, action: SNAPSHOT_ACTION, entityId },
      select: { id: true },
    });
    if (exists) continue;

    const [overdue, soon, valid] = await Promise.all([
      db.obligation.count({
        where: { tenantId: tenant.id, validUntil: statusDateRange("overdue", now, tenant.expiringSoonDays) },
      }),
      db.obligation.count({
        where: { tenantId: tenant.id, validUntil: statusDateRange("soon", now, tenant.expiringSoonDays) },
      }),
      db.obligation.count({
        where: { tenantId: tenant.id, validUntil: statusDateRange("valid", now, tenant.expiringSoonDays) },
      }),
    ]);
    const total = overdue + soon + valid;
    if (total === 0) continue; // an empty register has no score worth tracking

    await db.auditLog.create({
      data: {
        tenantId: tenant.id,
        actorId: null,
        action: SNAPSHOT_ACTION,
        entity: SNAPSHOT_ENTITY,
        entityId,
        after: { day, valid, soon, overdue, percent: percentOf(valid, total) } as Prisma.InputJsonValue,
      },
    });
    written += 1;
  }
  return { written };
}

/** The last two months of this tenant's snapshots, for the trend line. */
export async function listScoreSnapshots(ctx: Ctx, now: Date = new Date()): Promise<ScoreSnapshot[]> {
  const rows = await db.auditLog.findMany({
    where: {
      tenantId: ctx.tenantId,
      action: SNAPSHOT_ACTION,
      createdAt: { gte: new Date(now.getTime() - HISTORY_DAYS * 86_400_000) },
    },
    select: { after: true },
    orderBy: { createdAt: "asc" },
  });

  const out: ScoreSnapshot[] = [];
  for (const row of rows) {
    const after = row.after as { day?: unknown; percent?: unknown } | null;
    if (after && typeof after.day === "string" && typeof after.percent === "number") {
      out.push({ day: after.day, percent: after.percent });
    }
  }
  return out;
}
