import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { Ctx } from "@/lib/auth/ctx";

export interface AuditEntry {
  action: string; // e.g. "obligation.updated", "date.changed"
  entity: string; // e.g. "Obligation"
  entityId: string;
  before?: unknown;
  after?: unknown;
}

/**
 * Always called inside the caller's transaction (see mutate() in index.ts) —
 * an audit row written outside the mutation's transaction is a lie waiting
 * to happen the moment the mutation itself rolls back.
 */
export async function writeAudit(
  tx: Prisma.TransactionClient,
  ctx: Ctx,
  entry: AuditEntry
): Promise<void> {
  await tx.auditLog.create({
    data: {
      tenantId: ctx.tenantId,
      actorId: ctx.userId,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      before: (entry.before ?? undefined) as Prisma.InputJsonValue | undefined,
      after: (entry.after ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}

/**
 * Read side — the timestamped history shown on an obligation's detail page.
 * Includes the actor's name/email so the UI can render "A. Munteanu" instead
 * of a bare uuid; the audit trail is half the sales pitch, it has to read
 * like one.
 */
export async function listAuditLog(
  ctx: Ctx,
  filter?: { entity?: string; entityId?: string; take?: number }
) {
  return db.auditLog.findMany({
    where: {
      tenantId: ctx.tenantId,
      ...(filter?.entity ? { entity: filter.entity } : {}),
      ...(filter?.entityId ? { entityId: filter.entityId } : {}),
    },
    include: { actor: true },
    orderBy: { createdAt: "desc" },
    take: filter?.take ?? 50,
  });
}
