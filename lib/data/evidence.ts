import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import { mutate } from "./index";

export interface CreateEvidenceInput {
  obligationId: string;
  fileName: string;
  storagePath: string;
  sha256: string;
}

/**
 * Evidence has no tenantId of its own — it's scoped through its obligation,
 * so every lookup here goes through the obligation's tenantId, same as
 * everywhere else in lib/data.
 */
export async function getEvidence(ctx: Ctx, id: string) {
  const evidence = await db.evidence.findFirst({
    where: { id, obligation: { tenantId: ctx.tenantId } },
  });
  if (!evidence) throw new NotFoundError();
  return evidence;
}

/**
 * Attaching evidence to an obligation is treated as an edit of that
 * obligation for permission purposes — the same ADMIN/MANAGER roles that
 * can edit an obligation can attach proof to it; VIEWER cannot.
 */
export async function createEvidence(ctx: Ctx, input: CreateEvidenceInput) {
  return mutate(
    ctx,
    "obligation.update",
    async (tx) => {
      const obligation = await tx.obligation.findFirst({
        where: { id: input.obligationId, tenantId: ctx.tenantId },
      });
      if (!obligation) throw new NotFoundError();

      return tx.evidence.create({
        data: {
          obligationId: input.obligationId,
          fileName: input.fileName,
          storagePath: input.storagePath,
          sha256: input.sha256,
        },
      });
    },
    (evidence) => ({
      action: "evidence.uploaded",
      entity: "Obligation", // filed under the obligation's own history, not a separate Evidence trail
      entityId: input.obligationId,
      after: { fileName: input.fileName, sha256: input.sha256, evidenceId: evidence.id },
    })
  );
}
