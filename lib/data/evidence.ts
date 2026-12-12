import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import type { ExtractedFields } from "@/lib/ocr/types";
import { mutate } from "./index";
import { createTranslator } from "@/lib/i18n";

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
/**
 * The file was uploaded by the browser, so the path arrives from the client.
 * Storage policies already stop a write outside the tenant's folder; this
 * stops an Evidence row from *pointing* at one (another tenant's file, or a
 * "../" walk), which signed-URL reads would otherwise follow.
 */
export function isTenantEvidencePath(tenantId: string, storagePath: string): boolean {
  return storagePath.startsWith(`tenants/${tenantId}/`) && !storagePath.includes("..") && !storagePath.includes("//");
}

export async function createEvidence(ctx: Ctx, input: CreateEvidenceInput) {
  if (!isTenantEvidencePath(ctx.tenantId, input.storagePath)) {
    throw new ValidationError(createTranslator(ctx.locale)("error.validation"));
  }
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

/** Guardrail input — how many of this obligation's Evidence rows have already been read. */
export async function countExtractionsForObligation(ctx: Ctx, obligationId: string): Promise<number> {
  return db.evidence.count({
    where: {
      obligationId,
      obligation: { tenantId: ctx.tenantId },
      extractedFields: { not: Prisma.DbNull }, // DbNull, not JsonNull — we want "column has a value", not "value is JSON null"
    },
  });
}

/**
 * "Apply": the human has reviewed the extracted fields and confirmed them —
 * that review IS the trust boundary here (same as if they'd typed the date
 * manually into the edit form, which this permission already allows), so
 * this takes the fields as given rather than re-deriving them server-side.
 * Updates the obligation's validUntil/issuedOn and stamps the Evidence row,
 * in one transaction, with one audit row that explicitly records the
 * source as OCR — the defensibility story is "read from a document," not
 * "typed by someone who might have fat-fingered it."
 */
export async function applyExtraction(ctx: Ctx, evidenceId: string, fields: ExtractedFields) {
  return mutate(
    ctx,
    "obligation.update",
    async (tx) => {
      const evidence = await tx.evidence.findFirst({
        where: { id: evidenceId, obligation: { tenantId: ctx.tenantId } },
      });
      if (!evidence) throw new NotFoundError();

      const before = await tx.obligation.findUniqueOrThrow({ where: { id: evidence.obligationId } });

      await tx.evidence.update({
        where: { id: evidenceId },
        data: { extractedFields: fields as unknown as Prisma.InputJsonValue },
      });

      const updateData: { validUntil?: Date; issuedOn?: Date } = {};
      if (fields.validUntil) updateData.validUntil = new Date(fields.validUntil);
      if (fields.issuedOn) updateData.issuedOn = new Date(fields.issuedOn);

      const after = await tx.obligation.update({
        where: { id: evidence.obligationId },
        data: updateData,
      });

      return { obligationId: evidence.obligationId, before, after };
    },
    (result) => ({
      action: "obligation.date_extracted",
      entity: "Obligation",
      entityId: result.obligationId,
      before: { validUntil: result.before.validUntil, issuedOn: result.before.issuedOn },
      after: {
        validUntil: result.after.validUntil,
        issuedOn: result.after.issuedOn,
        source: "ocr",
        evidenceId,
        confidence: fields.confidence,
      },
    })
  );
}

/**
 * "Dismiss": the extracted fields are kept on the Evidence row for
 * debugging/improvement, but the obligation itself is untouched — the
 * human looked at the suggestion and said no.
 */
export async function dismissExtraction(ctx: Ctx, evidenceId: string, fields: ExtractedFields) {
  return mutate(
    ctx,
    "obligation.update",
    async (tx) => {
      const evidence = await tx.evidence.findFirst({
        where: { id: evidenceId, obligation: { tenantId: ctx.tenantId } },
      });
      if (!evidence) throw new NotFoundError();

      return tx.evidence.update({
        where: { id: evidenceId },
        data: { extractedFields: fields as unknown as Prisma.InputJsonValue },
      });
    },
    (evidence) => ({
      action: "evidence.ocr_dismissed",
      entity: "Obligation",
      entityId: evidence.obligationId,
      after: { evidenceId, confidence: fields.confidence },
    })
  );
}

/**
 * Not routed through mutate(): this is an internal usage counter, not
 * tenant-visible data, so it doesn't need permission-gating beyond "the
 * caller already got far enough to make a successful API call" or an audit
 * row (that would just add noise to the obligation history for every
 * extraction). Still tenant-scoped, still real writes — just not the kind
 * mutate() exists to guard.
 */
export async function incrementOcrUsage(ctx: Ctx): Promise<void> {
  await db.tenant.update({
    where: { id: ctx.tenantId },
    data: { ocrExtractionsThisMonth: { increment: 1 } },
  });
}


/**
 * A medical document got in (the certificate reader flagged it). GED keeps no
 * health data, so the Evidence row goes, and the caller deletes the stored
 * file. The audit row records THAT a medical file was removed and its hash —
 * nothing from it, not even its name, which may itself say too much.
 */
export async function removeMedicalEvidence(ctx: Ctx, evidenceId: string): Promise<{ storagePath: string }> {
  let snapshot: { obligationId: string; sha256: string | null } | null = null;
  return mutate(
    ctx,
    "obligation.update",
    async (tx) => {
      const evidence = await tx.evidence.findFirst({
        where: { id: evidenceId, obligation: { tenantId: ctx.tenantId } },
      });
      if (!evidence) throw new NotFoundError();
      snapshot = { obligationId: evidence.obligationId, sha256: evidence.sha256 };
      await tx.evidence.delete({ where: { id: evidence.id } });
      return { storagePath: evidence.storagePath };
    },
    () => ({
      action: "evidence.removed_medical",
      entity: "Obligation",
      entityId: snapshot?.obligationId ?? evidenceId,
      after: { evidenceId, sha256: snapshot?.sha256 ?? null, reason: "medical_document" },
    })
  );
}
