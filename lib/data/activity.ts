import { db } from "@/lib/db";
import type { Ctx } from "@/lib/auth/ctx";

/**
 * The dashboard's "recent activity" strip. Two tenant-scoped reads merged by
 * time: the immutable AuditLog (what people did) and the AlertLog (what GED
 * sent). Neither is a new source of truth — this is a read-only view over
 * rows the mutations and the alert cron already write.
 */
export type ActivityKind =
  | "renewed"
  | "created"
  | "updated"
  | "deleted"
  | "evidence"
  | "extracted"
  | "document"
  | "alert"
  | "settings"
  | "other";

export interface ActivityEntry {
  id: string;
  kind: ActivityKind;
  at: Date;
  /** The obligation's title where there is one, else null (tenant-level events). */
  subject: string | null;
  actorName: string | null;
}

const KIND_BY_ACTION: Record<string, ActivityKind> = {
  "obligation.renewed": "renewed",
  "obligation.created": "created",
  "obligation.updated": "updated",
  "obligation.deleted": "deleted",
  "obligation.date_extracted": "extracted",
  "evidence.uploaded": "evidence",
  "document.generated": "document",
  "tenant.settings_updated": "settings",
};

/** The title an audit row carries in its own payload, for rows since deleted. */
function titleFromPayload(value: unknown): string | null {
  if (value && typeof value === "object" && "title" in value) {
    const title = (value as { title?: unknown }).title;
    if (typeof title === "string") return title;
  }
  return null;
}

export async function listRecentActivity(ctx: Ctx, take = 5): Promise<ActivityEntry[]> {
  // Over-read both sides so the merge still has `take` entries even when one
  // of them dominates, then cut once.
  const [audit, alerts] = await Promise.all([
    db.auditLog.findMany({
      where: { tenantId: ctx.tenantId },
      include: { actor: true },
      orderBy: { createdAt: "desc" },
      take,
    }),
    db.alertLog.findMany({
      where: { tenantId: ctx.tenantId },
      orderBy: { sentAt: "desc" },
      take,
    }),
  ]);

  const obligationIds = new Set<string>([
    ...audit.filter((row) => row.entity === "Obligation").map((row) => row.entityId),
    ...alerts.map((row) => row.obligationId),
  ]);

  const titles = new Map<string, string>();
  if (obligationIds.size > 0) {
    const rows = await db.obligation.findMany({
      where: { tenantId: ctx.tenantId, id: { in: [...obligationIds] } },
      select: { id: true, title: true },
    });
    for (const row of rows) titles.set(row.id, row.title);
  }

  const entries: ActivityEntry[] = [
    ...audit.map((row) => ({
      id: `au-${row.id}`,
      kind: KIND_BY_ACTION[row.action] ?? ("other" as ActivityKind),
      at: row.createdAt,
      subject:
        titles.get(row.entityId) ??
        titleFromPayload(row.after) ??
        titleFromPayload(row.before),
      actorName: row.actor?.name ?? row.actor?.email ?? null,
    })),
    ...alerts.map((row) => ({
      id: `al-${row.id}`,
      kind: "alert" as ActivityKind,
      at: row.sentAt,
      subject: titles.get(row.obligationId) ?? null,
      actorName: null,
    })),
  ];

  return entries
    // "someone changed something, we no longer know what to" is noise: an
    // entry with neither a known kind nor a subject left to name is dropped
    // rather than rendered as a blank line.
    .filter((entry) => entry.kind !== "other" || entry.subject !== null)
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, take);
}
