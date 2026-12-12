// Deleting stored evidence files — only ever for GDPR reasons (a medical
// document that got in, a person's erasure). Uses the service-role client:
// storage policies give users no delete right, on purpose.

import { createAdminClient } from "@/lib/supabase/admin";

const EVIDENCE_BUCKET = "evidence";

/**
 * Best effort, and it says so: the database rows are already gone by the
 * time this runs, so a storage hiccup must not undo them — it is logged for
 * a retry instead, and the count of files actually removed is returned.
 */
export async function removeEvidenceFiles(paths: string[]): Promise<number> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return 0;
  try {
    const { data, error } = await createAdminClient().storage.from(EVIDENCE_BUCKET).remove(unique);
    if (error) throw error;
    return data?.length ?? 0;
  } catch (err) {
    console.error(`Removing ${unique.length} evidence file(s) failed — retry by hand:`, unique, err);
    return 0;
  }
}
