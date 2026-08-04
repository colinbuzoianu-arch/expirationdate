"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createEvidence, getEvidence } from "@/lib/data/evidence";
import { friendlyMessage } from "@/lib/actions/errors";
import { t } from "@/lib/i18n/app.en";

const EVIDENCE_BUCKET = "evidence";
const SIGNED_URL_TTL_SECONDS = 300; // 5 minutes

export async function createEvidenceAction(
  obligationId: string,
  input: { fileName: string; storagePath: string; sha256: string }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await requireCtx();

  try {
    await createEvidence(ctx, { obligationId, ...input });
  } catch (err) {
    return { ok: false, error: friendlyMessage(err) };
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
    return { ok: false, error: friendlyMessage(err) };
  }
}
