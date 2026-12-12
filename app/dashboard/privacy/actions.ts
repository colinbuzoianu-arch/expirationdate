"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/session";
import { erasePersonalData, deleteOrphanAccount, subjectRef, normalizeQuery } from "@/lib/data/privacy";
import { deleteAuthUser } from "@/lib/auth/invite";
import { removeEvidenceFiles } from "@/lib/storage/remove";
import { handleActionError } from "@/lib/actions/errors";
import { createTranslator } from "@/lib/i18n";

const PRIVACY_PATH = "/dashboard/privacy";

/**
 * Erasure. The tenant's data is anonymised in one transaction; then, outside
 * it, the evidence files (if chosen) and — only when no other tenant still
 * has them — the person's app account and Supabase login.
 */
export async function eraseAction(formData: FormData) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  let notice = "";

  try {
    const raw = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };
    const query = normalizeQuery(raw, t);
    const replacement = t("privacy.anonymised", { ref: subjectRef(query).slice(0, 6) });

    const result = await erasePersonalData(ctx, raw, {
      deleteEvidenceFiles: formData.get("deleteFiles") === "1",
      replacement,
    });

    const filesDeleted = await removeEvidenceFiles(result.storagePaths);
    let accountDeleted = false;
    if (result.deleteAccountId) {
      await deleteOrphanAccount(result.deleteAccountId);
      accountDeleted = await deleteAuthUser(result.deleteAccountId);
    }

    notice = t("privacy.erase.done", {
      obligations: result.obligationsAnonymised + result.obligationsUnassigned,
      documents: result.documentsAnonymised,
      audit: result.auditEntriesAnonymised,
      alerts: result.alertsAnonymised,
      files: filesDeleted,
    });
    if (accountDeleted) notice += " " + t("privacy.erase.accountDeleted");
  } catch (err) {
    handleActionError(err, PRIVACY_PATH, ctx.locale);
  }

  revalidatePath("/dashboard", "layout");
  redirect(`${PRIVACY_PATH}?notice=${encodeURIComponent(notice)}`);
}
