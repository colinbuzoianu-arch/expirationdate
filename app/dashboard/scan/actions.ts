"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/session";
import { createEvidence } from "@/lib/data/evidence";
import { friendlyMessage } from "@/lib/actions/errors";
import { createTranslator } from "@/lib/i18n";

/**
 * The scan flow's upload step: the browser has put the photo in storage
 * under the obligation's folder; this records it as evidence and hands back
 * the evidence id, which the certificate read (extractCertificateAction)
 * needs next. The path is re-checked: it arrives from the client.
 */
export async function scanAttachAction(
  obligationId: string,
  input: { fileName: string; storagePath: string; sha256: string }
): Promise<{ ok: true; evidenceId: string } | { ok: false; error: string }> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  if (!input.storagePath.startsWith(`tenants/${ctx.tenantId}/obligations/${obligationId}/`) || input.storagePath.includes("..")) {
    return { ok: false, error: t("error.validation") };
  }

  try {
    const evidence = await createEvidence(ctx, { obligationId, ...input });
    revalidatePath(`/dashboard/obligations/${obligationId}`);
    return { ok: true, evidenceId: evidence.id };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}
