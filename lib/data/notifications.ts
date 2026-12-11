// Read side of the bell: three small tenant-scoped queries, assembled into
// notifications by lib/domain/notifications (pure, tested on its own).

import { db } from "@/lib/db";
import type { Ctx } from "@/lib/auth/ctx";
import {
  ASSIGNED_LOOKBACK_DAYS,
  DUE_SOON_DAYS,
  buildNotifications,
  type Notification,
} from "@/lib/domain/notifications";

const DAY = 86_400_000;
const SELECT = { id: true, title: true, type: true, validUntil: true } as const;

export async function listNotifications(ctx: Ctx, lastSeen: Date, now: Date = new Date()): Promise<Notification[]> {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const horizon = new Date(todayUtc + (DUE_SOON_DAYS + 1) * DAY);
  const isAdmin = ctx.role === "ADMIN";

  const [mine, unassigned, assignments] = await Promise.all([
    db.obligation.findMany({
      where: { tenantId: ctx.tenantId, ownerId: ctx.userId, validUntil: { lt: horizon } },
      select: SELECT,
    }),
    isAdmin
      ? db.obligation.findMany({
          where: { tenantId: ctx.tenantId, ownerId: null, validUntil: { lt: horizon } },
          select: SELECT,
        })
      : Promise.resolve([]),
    // "Someone handed this to me": a create or an edit (single or bulk) whose
    // new owner is me, made by somebody else, in the last two weeks.
    db.auditLog.findMany({
      where: {
        tenantId: ctx.tenantId,
        action: { in: ["obligation.created", "obligation.updated"] },
        createdAt: { gte: new Date(now.getTime() - ASSIGNED_LOOKBACK_DAYS * DAY) },
        after: { path: ["ownerId"], equals: ctx.userId },
        // Not my own doing — and a system-made change (no actor) counts as someone else's.
        OR: [{ actorId: null }, { actorId: { not: ctx.userId } }],
      },
      include: { actor: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  // Titles come from the live obligation (it may have been renamed), and an
  // assignment of something since deleted — or since reassigned away from
  // me — is dropped.
  const assignedIds = [...new Set(assignments.map((a) => a.entityId))];
  const live = assignedIds.length
    ? await db.obligation.findMany({
        where: { tenantId: ctx.tenantId, id: { in: assignedIds }, ownerId: ctx.userId },
        select: SELECT,
      })
    : [];
  const liveById = new Map(live.map((o) => [o.id, o]));

  return buildNotifications({
    mine,
    unassigned,
    isAdmin,
    lastSeen,
    now,
    assignedToMe: assignments.flatMap((a) => {
      const o = liveById.get(a.entityId);
      if (!o) return [];
      return [
        {
          obligationId: o.id,
          title: o.title,
          type: o.type,
          validUntil: o.validUntil,
          at: a.createdAt,
          actorName: a.actor?.name ?? a.actor?.email ?? null,
        },
      ];
    }),
  });
}
