import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import type { DocumentCountry } from "@/lib/documents/types";
import { mutate } from "./index";

export interface SaveGeneratedDocumentInput {
  obligationId: string;
  documentType: string;
  country: DocumentCountry;
  title: string;
  content: string;
  legalBasis: string;
  reviewDate: Date;
  reviewRecurrence: string;
}

/** Guardrail input — how many documents have already been generated from this obligation. */
export async function countGeneratedDocumentsForObligation(ctx: Ctx, obligationId: string): Promise<number> {
  return db.generatedDocument.count({
    where: { obligationId, tenantId: ctx.tenantId },
  });
}

/**
 * Not routed through mutate(): same reasoning as incrementOcrUsage — an
 * internal usage counter, not tenant-visible data, doesn't need
 * permission-gating beyond "the caller already made a successful API call"
 * or an audit row. Increments only on a successful generation — a failed
 * call shouldn't cost the tenant quota.
 */
export async function incrementDocGenerationUsage(ctx: Ctx): Promise<void> {
  await db.tenant.update({
    where: { id: ctx.tenantId },
    data: { docGenerationsThisMonth: { increment: 1 } },
  });
}

function reviewTitleFor(country: DocumentCountry, documentTitle: string): string {
  return country === "RO" ? `Revizuire: ${documentTitle}` : `Überprüfung: ${documentTitle}`;
}

/**
 * The loop: "the document you generated today appears in your register with
 * a review date." Creates the GeneratedDocument row AND a new tracking
 * Obligation for its review cycle in one transaction — these two writes must
 * never happen one without the other, or the product's central promise (you
 * get an alert when it's time to update it) silently breaks for that one
 * document. Two audit entries: one on the source obligation (documenting
 * that a document was generated from it), one on the new review obligation
 * (its own creation record) — both carry `source: "generated"`.
 *
 * allowDemo: true — the one deliberate exception to the demo tenant's
 * read-only guarantee (see the comment on mutate() in lib/data/index.ts).
 * Demo visitors get to see the full loop, not just a preview, and the demo
 * tenant is deleted and recreated from scratch every night, so nothing this
 * writes outlives the day it was created.
 */
export async function saveGeneratedDocument(ctx: Ctx, input: SaveGeneratedDocumentInput) {
  return mutate(
    ctx,
    "obligation.create",
    async (tx) => {
      const source = await tx.obligation.findFirst({
        where: { id: input.obligationId, tenantId: ctx.tenantId },
      });
      if (!source) throw new NotFoundError();

      const reviewObligation = await tx.obligation.create({
        data: {
          tenantId: ctx.tenantId,
          siteId: source.siteId,
          area: source.area,
          type: "CUSTOM",
          subjectType: "DOCUMENT",
          subjectLabel: input.title,
          title: reviewTitleFor(input.country, input.title),
          validUntil: input.reviewDate,
          recurrence: input.reviewRecurrence,
          catalogueId: null,
        },
      });

      const document = await tx.generatedDocument.create({
        data: {
          tenantId: ctx.tenantId,
          obligationId: input.obligationId,
          documentType: input.documentType,
          title: input.title,
          content: input.content,
          legalBasis: input.legalBasis,
          reviewObligationId: reviewObligation.id,
        },
      });

      return { document, reviewObligation, source };
    },
    (result) => [
      {
        action: "document.generated",
        entity: "Obligation",
        entityId: result.source.id,
        after: {
          documentId: result.document.id,
          documentType: result.document.documentType,
          title: result.document.title,
          reviewObligationId: result.reviewObligation.id,
          source: "generated",
        },
      },
      {
        action: "obligation.created",
        entity: "Obligation",
        entityId: result.reviewObligation.id,
        after: {
          ...result.reviewObligation,
          source: "generated",
          generatedDocumentId: result.document.id,
        },
      },
    ],
    { allowDemo: true }
  );
}

/** For the "Generated documents" section on the obligation detail page. */
export async function listGeneratedDocumentsForObligation(ctx: Ctx, obligationId: string) {
  return db.generatedDocument.findMany({
    where: { obligationId, tenantId: ctx.tenantId },
    orderBy: { createdAt: "desc" },
  });
}

/** For the Markdown download route — tenant-scoped, same "not found or not yours" shape as everything else. */
export async function getGeneratedDocument(ctx: Ctx, id: string) {
  const doc = await db.generatedDocument.findFirst({ where: { id, tenantId: ctx.tenantId } });
  if (!doc) throw new NotFoundError();
  return doc;
}
