"use server";

import Anthropic from "@anthropic-ai/sdk";
import { removeEvidenceFiles } from "@/lib/storage/remove";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  createEvidence,
  getEvidence,
  countExtractionsForObligation,
  incrementOcrUsage,
  applyExtraction,
  dismissExtraction,
  removeMedicalEvidence,
} from "@/lib/data/evidence";
import {
  countGeneratedDocumentsForObligation,
  incrementDocGenerationUsage,
  saveGeneratedDocument,
} from "@/lib/data/documents";
import { getObligation } from "@/lib/data/obligations";
import { getTenant } from "@/lib/data/tenants";
import { findCatalogueEntry } from "@/lib/catalogue";
import { extractCertificateFields, FileTooLargeError, UnsupportedMediaTypeError } from "@/lib/ocr/extract";
import type { ExtractedFields } from "@/lib/ocr/types";
import { generateDocument } from "@/lib/documents/generate";
import type { GeneratedDocument } from "@/lib/documents/generate";
import { findTemplate, isDocumentCountry } from "@/lib/documents/templates";
import { hasPermission } from "@/lib/auth/rbac";
import { DemoReadOnlyError, ForbiddenError } from "@/lib/errors";
import { friendlyMessage } from "@/lib/actions/errors";
import { createTranslator } from "@/lib/i18n";

const EVIDENCE_BUCKET = "evidence";
const SIGNED_URL_TTL_SECONDS = 300; // 5 minutes
const MAX_EXTRACTIONS_PER_OBLIGATION = 5;
const MAX_DOCUMENTS_PER_OBLIGATION = 10;

function mediaTypeFromFileName(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream"; // rejected by extractCertificateFields as unsupported
}

export async function createEvidenceAction(
  obligationId: string,
  input: { fileName: string; storagePath: string; sha256: string }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await requireCtx();

  try {
    await createEvidence(ctx, { obligationId, ...input });
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }

  revalidatePath(`/dashboard/obligations/${obligationId}`);
  return { ok: true };
}

/**
 * A signed URL, not a public link — the bucket is private and this is the
 * only sanctioned way to read a file out of it. Generated fresh on click
 * rather than at page-render time: pre-generating them at load would just
 * mean most expire unused before anyone clicks "View".
 */
export async function getEvidenceSignedUrlAction(
  evidenceId: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  try {
    const evidence = await getEvidence(ctx, evidenceId);
    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from(EVIDENCE_BUCKET)
      .createSignedUrl(evidence.storagePath, SIGNED_URL_TTL_SECONDS);

    if (error || !data) {
      return { ok: false, error: t("detail.evidenceViewFailed") };
    }
    return { ok: true, url: data.signedUrl };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}

/**
 * Extraction only — this does NOT touch the obligation or write an audit
 * row (applying/dismissing are separate actions below). Guardrails run
 * BEFORE the API call, in order: demo tenants are refused first (never
 * burn API credits on a demo visitor, checked before anything else, same
 * "isDemo first" discipline as mutate()), then the per-obligation cap, then
 * the tenant's monthly cap. The usage counter increments only on a
 * successful call — a failed extraction shouldn't cost the tenant quota.
 */
export async function extractCertificateAction(
  evidenceId: string
): Promise<{ ok: true; data: ExtractedFields } | { ok: false; error: string; removed?: true }> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  if (ctx.isDemo) {
    return { ok: false, error: friendlyMessage(new DemoReadOnlyError(), ctx.locale) };
  }

  try {
    const evidence = await getEvidence(ctx, evidenceId);
    const obligation = await getObligation(ctx, evidence.obligationId);
    const tenant = await getTenant(ctx);

    const usedOnThisObligation = await countExtractionsForObligation(ctx, obligation.id);
    if (usedOnThisObligation >= MAX_EXTRACTIONS_PER_OBLIGATION) {
      return { ok: false, error: t("ocr.error.obligationLimitReached") };
    }
    if (tenant.ocrExtractionsThisMonth >= tenant.ocrExtractionLimit) {
      return { ok: false, error: t("ocr.error.tenantLimitReached") };
    }

    const catalogueEntry = obligation.catalogueId ? findCatalogueEntry(obligation.catalogueId) : undefined;

    const supabase = createClient();
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(EVIDENCE_BUCKET)
      .createSignedUrl(evidence.storagePath, SIGNED_URL_TTL_SECONDS);

    if (signedUrlError || !signedUrlData) {
      return { ok: false, error: t("detail.evidenceViewFailed") };
    }

    const fields = await extractCertificateFields(
      signedUrlData.signedUrl,
      mediaTypeFromFileName(evidence.fileName),
      {
        type: obligation.type,
        title: obligation.title,
        country: tenant.country,
        legalBasis: catalogueEntry?.legalBasis,
      }
    );

    await incrementOcrUsage(ctx);

    // A medical document: GED keeps no health data. The row goes first (that
    // is what the app shows), then the file; the person is told plainly.
    if (fields.isMedical) {
      const { storagePath } = await removeMedicalEvidence(ctx, evidence.id);
      await removeEvidenceFiles([storagePath]);
      revalidatePath(`/dashboard/obligations/${obligation.id}`);
      return { ok: false, error: t("ocr.medicalRemoved"), removed: true };
    }

    return { ok: true, data: fields };
  } catch (err) {
    // Never expose a raw API error message to the user.
    console.error("Certificate extraction failed:", err);
    if (err instanceof FileTooLargeError) return { ok: false, error: t("ocr.error.fileTooLarge") };
    if (err instanceof UnsupportedMediaTypeError) return { ok: false, error: t("detail.evidenceUnsupported") };
    if (err instanceof Anthropic.APIConnectionTimeoutError) return { ok: false, error: t("ocr.error.timeout") };
    if (err instanceof Anthropic.APIError) return { ok: false, error: t("ocr.error.generic") };
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}

/**
 * "Apply": the reviewer confirmed the extracted fields, so they're written
 * to the obligation. Takes the fields straight from the client rather than
 * re-running extraction — the human's confirmation is the trust boundary,
 * same as if they'd typed the date into the manual edit form (which this
 * same obligation.update permission already allows).
 */
export async function applyCertificateExtractionAction(
  evidenceId: string,
  fields: ExtractedFields
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await requireCtx();

  try {
    const result = await applyExtraction(ctx, evidenceId, fields);
    revalidatePath(`/dashboard/obligations/${result.obligationId}`);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}

/** "Dismiss": keeps the extraction on record for debugging, changes nothing on the obligation. */
export async function dismissCertificateExtractionAction(
  evidenceId: string,
  fields: ExtractedFields
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await requireCtx();

  try {
    await dismissExtraction(ctx, evidenceId, fields);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}

/**
 * Generation only — nothing is saved yet (that's saveGeneratedDocumentAction
 * below). Unlike extractCertificateAction, demo tenants are deliberately
 * NOT refused here: seeing the AI actually draft a document, then save it
 * and watch a review obligation appear in the register, is the point of
 * letting a demo visitor try this feature at all (see saveGeneratedDocument
 * in lib/data/documents.ts for the matching write-side exception). The
 * per-obligation and tenant-monthly caps below still apply to demo the same
 * as everyone else — and the demo tenant is deleted and recreated nightly,
 * so its counters are effectively fresh every morning regardless.
 * "GED drafts, it does not certify" — the legal basis passed to the model is
 * the obligation's own catalogue-derived reference, or "unspecified" for a
 * manually-created obligation with none; the prompt never lets the model
 * invent one either way.
 */
export async function generateDocumentAction(
  obligationId: string,
  documentType: string
): Promise<{ ok: true; data: GeneratedDocument } | { ok: false; error: string }> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  if (!ctx.isDemo && !hasPermission(ctx, "obligation.create")) {
    return { ok: false, error: friendlyMessage(new ForbiddenError(), ctx.locale) };
  }

  try {
    const obligation = await getObligation(ctx, obligationId);
    const tenant = await getTenant(ctx);

    if (!isDocumentCountry(tenant.country)) {
      return { ok: false, error: t("documents.error.templateNotAvailable") };
    }
    const template = findTemplate(documentType, tenant.country);
    if (!template) {
      return { ok: false, error: t("documents.error.templateNotAvailable") };
    }

    const usedOnThisObligation = await countGeneratedDocumentsForObligation(ctx, obligationId);
    if (usedOnThisObligation >= MAX_DOCUMENTS_PER_OBLIGATION) {
      return { ok: false, error: t("documents.error.obligationLimitReached") };
    }
    if (tenant.docGenerationsThisMonth >= tenant.docGenerationLimit) {
      return { ok: false, error: t("documents.error.tenantLimitReached") };
    }

    const legalBasis = obligation.catalogueId
      ? findCatalogueEntry(obligation.catalogueId)?.legalBasis ?? "unspecified"
      : "unspecified";

    const generated = await generateDocument({
      template,
      obligation: {
        title: obligation.title,
        legalBasis,
        type: obligation.type,
        area: obligation.area ?? undefined,
      },
      tenant: {
        name: tenant.name,
        siteName: obligation.site?.name ?? tenant.name,
        country: tenant.country,
      },
    });

    await incrementDocGenerationUsage(ctx);

    return { ok: true, data: generated };
  } catch (err) {
    console.error("Document generation failed:", err);
    if (err instanceof Anthropic.APIConnectionTimeoutError) return { ok: false, error: t("documents.error.timeout") };
    if (err instanceof Anthropic.APIError) return { ok: false, error: t("documents.error.generic") };
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}

/**
 * "Save & track review": creates the GeneratedDocument row and its review
 * Obligation in one transaction (see lib/data/documents.ts). Re-derives the
 * template from documentType + tenant.country server-side rather than
 * trusting a client-supplied recurrence — the same "don't trust the client
 * for anything that isn't the human's own edit" discipline as the register
 * builder's confirm step.
 */
export async function saveGeneratedDocumentAction(
  obligationId: string,
  documentType: string,
  generated: GeneratedDocument
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  try {
    const tenant = await getTenant(ctx);
    if (!isDocumentCountry(tenant.country)) {
      return { ok: false, error: t("documents.error.templateNotAvailable") };
    }
    const template = findTemplate(documentType, tenant.country);
    if (!template) {
      return { ok: false, error: t("documents.error.templateNotAvailable") };
    }

    await saveGeneratedDocument(ctx, {
      obligationId,
      documentType,
      country: template.country,
      title: generated.title,
      content: generated.content,
      legalBasis: generated.legalBasis,
      reviewDate: new Date(generated.reviewDate),
      reviewRecurrence: template.reviewRecurrence,
    });

    revalidatePath(`/dashboard/obligations/${obligationId}`);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}
