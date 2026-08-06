"use server";

import { z } from "zod";
import { ObligationType, SubjectType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { ForbiddenError } from "@/lib/errors";
import { friendlyMessage } from "@/lib/actions/errors";
import { listMembers } from "@/lib/data/tenants";
import { bulkImportObligations } from "@/lib/data/import";
import type { CreateObligationInput } from "@/lib/data/obligations";
import { parseSpreadsheetFile, MAX_IMPORT_FILE_BYTES } from "@/lib/import/parse";
import { detectColumns, type ImportField } from "@/lib/import/detect";
import { createTranslator } from "@/lib/i18n";

export interface UploadResult {
  headers: string[];
  rows: Record<string, string>[];
  detected: Partial<Record<ImportField, string>>;
}

/**
 * Step 1: parse the uploaded file server-side and hand the full parsed
 * sheet back to the client. There's nowhere to persist an in-progress
 * import between requests, so the client holds the parsed rows in memory
 * for the mapping/preview steps and resends the final, valid rows to
 * confirmImportAction below.
 */
export async function uploadImportAction(
  formData: FormData
): Promise<{ ok: true; data: UploadResult } | { ok: false; error: string }> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  if (ctx.isDemo || !hasPermission(ctx, "obligation.create")) {
    return { ok: false, error: friendlyMessage(new ForbiddenError(), ctx.locale) };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: t("import.error.noFile") };
  }
  if (!/\.(csv|xlsx)$/i.test(file.name)) {
    return { ok: false, error: t("import.error.unsupportedType") };
  }
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return { ok: false, error: t("import.error.tooLarge") };
  }

  let headers: string[];
  let rows: Record<string, string>[];
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const sheet = await parseSpreadsheetFile(buffer);
    headers = sheet.headers;
    rows = sheet.rows;
  } catch {
    return { ok: false, error: t("import.error.parseFailed") };
  }

  if (headers.length === 0 || rows.length === 0) {
    return { ok: false, error: t("import.error.empty") };
  }

  return { ok: true, data: { headers, rows, detected: detectColumns(headers) } };
}

const importRowSchema = z.object({
  title: z.string().trim().min(1).max(200),
  type: z.nativeEnum(ObligationType),
  subjectLabel: z.string().trim().min(1).max(200),
  area: z.string().trim().max(100).nullable(),
  validFrom: z.string().trim().nullable(),
  validUntil: z.string().trim().min(1),
  recurrence: z.string().trim().nullable(),
  ownerEmail: z.string().trim().nullable(),
});

const confirmImportSchema = z.array(importRowSchema).min(1).max(2000);

/**
 * Step 2 (confirm): the client has already mapped columns, parsed dates and
 * types, and dropped invalid rows (lib/import/parse.ts, run client-side on
 * the rows returned by uploadImportAction above) — this only re-validates
 * shape server-side (never trust the client for the actual write) and
 * resolves ownerEmail against real tenant members before creating.
 */
export async function confirmImportAction(
  payload: unknown
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  if (ctx.isDemo || !hasPermission(ctx, "obligation.create")) {
    return { ok: false, error: friendlyMessage(new ForbiddenError(), ctx.locale) };
  }

  const parsed = confirmImportSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: t("error.validation") };
  }

  const members = await listMembers(ctx);
  const memberIdByEmail = new Map(members.map((m) => [m.email.toLowerCase(), m.id]));

  const inputs: CreateObligationInput[] = parsed.data.map((row) => ({
    type: row.type,
    // CSV import has no natural subject-type signal (no such column in the
    // brief's field table) — ASSET is the closest generic default across
    // the obligation types a spreadsheet import realistically carries.
    subjectType: SubjectType.ASSET,
    subjectLabel: row.subjectLabel,
    title: row.title,
    area: row.area || null,
    validFrom: row.validFrom ? new Date(row.validFrom) : null,
    validUntil: new Date(row.validUntil),
    recurrence: row.recurrence || null,
    ownerId: row.ownerEmail ? memberIdByEmail.get(row.ownerEmail.toLowerCase()) ?? null : null,
  }));

  try {
    const created = await bulkImportObligations(ctx, inputs);
    revalidatePath("/dashboard");
    return { ok: true, count: created.length };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}
