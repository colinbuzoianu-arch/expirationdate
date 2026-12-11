"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/session";
import {
  attachEvidenceToMany,
  reassignMany,
  renewMany,
  type SharedEvidenceInput,
} from "@/lib/data/bulk";
import { friendlyMessage } from "@/lib/actions/errors";
import { createTranslator } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";

export type BulkResult = { ok: true; message: string } | { ok: false; error: string };

function refresh() {
  revalidatePath("/dashboard/register");
  revalidatePath("/dashboard");
}

export async function bulkRenewAction(ids: string[]): Promise<BulkResult> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  try {
    const { renewed, skippedNoRecurrence } = await renewMany(ctx, ids);
    refresh();
    const parts = [plural(t, ctx.locale, "bulk.done.renewed", renewed)];
    if (skippedNoRecurrence > 0) {
      parts.push(plural(t, ctx.locale, "bulk.done.skippedNoRecurrence", skippedNoRecurrence));
    }
    return { ok: true, message: parts.join(" ") };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}

export async function bulkReassignAction(ids: string[], ownerId: string | null): Promise<BulkResult> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  try {
    const { updated } = await reassignMany(ctx, ids, ownerId || null);
    refresh();
    return { ok: true, message: plural(t, ctx.locale, "bulk.done.reassigned", updated) };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}

export async function bulkEvidenceAction(ids: string[], input: SharedEvidenceInput): Promise<BulkResult> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  try {
    const { attached } = await attachEvidenceToMany(ctx, ids, input);
    refresh();
    return { ok: true, message: plural(t, ctx.locale, "bulk.done.attached", attached) };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}
