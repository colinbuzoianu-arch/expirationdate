// Bulk actions from the register: renew, reassign, attach one evidence file
// to many obligations. Each is ONE mutate() — one transaction, so a bulk
// action either lands on every selected row or on none — with one audit row
// per obligation, shaped exactly like the single-row action's, so an
// obligation's own history can't tell (and doesn't need to know) whether it
// was renewed alone or with nineteen others.

import { NotFoundError, ValidationError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import { nextCycle } from "@/lib/domain/recurrence";
import { createTranslator } from "@/lib/i18n";
import type { AuditEntry } from "./audit";
import { mutate } from "./index";

/** Enough for any real selection, small enough that one transaction stays quick. */
export const BULK_LIMIT = 200;

export function cleanIds(ids: readonly unknown[]): string[] {
  return [...new Set(ids.filter((id): id is string => typeof id === "string" && id.length > 0))];
}

function guardSize(ctx: Ctx, ids: string[]) {
  const t = createTranslator(ctx.locale);
  if (ids.length === 0) throw new ValidationError(t("bulk.error.nothingSelected"));
  if (ids.length > BULK_LIMIT) throw new ValidationError(t("bulk.error.tooMany", { max: BULK_LIMIT }));
}

export interface BulkRenewResult {
  renewed: number;
  /** One-off obligations: no recurrence means no "next cycle" to move to — they need a date, one at a time. */
  skippedNoRecurrence: number;
}

export async function renewMany(ctx: Ctx, rawIds: readonly unknown[]): Promise<BulkRenewResult> {
  const ids = cleanIds(rawIds);
  guardSize(ctx, ids);
  const audit: AuditEntry[] = [];

  const result = await mutate(
    ctx,
    "obligation.update",
    async (tx) => {
      const rows = await tx.obligation.findMany({
        where: { id: { in: ids }, tenantId: ctx.tenantId },
      });
      if (rows.length === 0) throw new NotFoundError();

      let renewed = 0;
      let skippedNoRecurrence = 0;
      for (const row of rows) {
        if (!row.recurrence) {
          skippedNoRecurrence += 1;
          continue;
        }
        const next = nextCycle(row.validUntil, row.recurrence);
        await tx.obligation.update({ where: { id: row.id }, data: { validUntil: next } });
        audit.push({
          action: "obligation.renewed",
          entity: "Obligation",
          entityId: row.id,
          before: { validUntil: row.validUntil },
          after: { validUntil: next, bulk: true },
        });
        renewed += 1;
      }
      return { renewed, skippedNoRecurrence };
    },
    () => audit
  );

  return result;
}

/**
 * ownerId null = unassign. A non-null owner must be a member of THIS tenant:
 * otherwise a crafted request could make the alert engine email a stranger.
 */
export async function reassignMany(
  ctx: Ctx,
  rawIds: readonly unknown[],
  ownerId: string | null
): Promise<{ updated: number }> {
  const ids = cleanIds(rawIds);
  guardSize(ctx, ids);
  const audit: AuditEntry[] = [];

  return mutate(
    ctx,
    "obligation.update",
    async (tx) => {
      if (ownerId) {
        const member = await tx.membership.findUnique({
          where: { tenantId_userId: { tenantId: ctx.tenantId, userId: ownerId } },
        });
        if (!member) throw new NotFoundError();
      }

      const rows = await tx.obligation.findMany({
        where: { id: { in: ids }, tenantId: ctx.tenantId },
        select: { id: true, ownerId: true },
      });
      if (rows.length === 0) throw new NotFoundError();

      const changing = rows.filter((r) => r.ownerId !== ownerId);
      if (changing.length > 0) {
        await tx.obligation.updateMany({
          where: { id: { in: changing.map((r) => r.id) }, tenantId: ctx.tenantId },
          data: { ownerId },
        });
      }
      for (const r of changing) {
        audit.push({
          action: "obligation.updated",
          entity: "Obligation",
          entityId: r.id,
          before: { ownerId: r.ownerId },
          after: { ownerId, bulk: true },
        });
      }
      return { updated: changing.length };
    },
    () => audit
  );
}

export interface SharedEvidenceInput {
  fileName: string;
  storagePath: string;
  sha256: string;
}

/**
 * One uploaded file, one Evidence row per selected obligation — the training
 * attendance sheet that covers fourteen people's trainings at once. The file
 * was uploaded by the browser under this tenant's folder; the path is
 * re-checked here, since it arrives from the client.
 */
export async function attachEvidenceToMany(
  ctx: Ctx,
  rawIds: readonly unknown[],
  input: SharedEvidenceInput
): Promise<{ attached: number }> {
  const ids = cleanIds(rawIds);
  guardSize(ctx, ids);
  const t = createTranslator(ctx.locale);

  const prefix = `tenants/${ctx.tenantId}/`;
  if (!input.storagePath.startsWith(prefix) || input.storagePath.includes("..")) {
    throw new ValidationError(t("error.validation"));
  }
  if (!/^[a-f0-9]{64}$/.test(input.sha256) || !input.fileName.trim()) {
    throw new ValidationError(t("error.validation"));
  }

  const audit: AuditEntry[] = [];

  return mutate(
    ctx,
    "obligation.update",
    async (tx) => {
      const rows = await tx.obligation.findMany({
        where: { id: { in: ids }, tenantId: ctx.tenantId },
        select: { id: true },
      });
      if (rows.length === 0) throw new NotFoundError();

      for (const r of rows) {
        const evidence = await tx.evidence.create({
          data: {
            obligationId: r.id,
            fileName: input.fileName,
            storagePath: input.storagePath,
            sha256: input.sha256,
          },
        });
        audit.push({
          action: "evidence.uploaded",
          entity: "Obligation",
          entityId: r.id,
          after: { fileName: input.fileName, sha256: input.sha256, evidenceId: evidence.id, bulk: true },
        });
      }
      return { attached: rows.length };
    },
    () => audit
  );
}
