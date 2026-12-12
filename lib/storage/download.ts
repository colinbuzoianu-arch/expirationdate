// Fetching evidence files for the inspection pack, with the service-role
// client (the pack is built server-side for a user already checked for
// audit.export). Only paths inside the tenant's own folder are fetched.

import { createAdminClient } from "@/lib/supabase/admin";
import { isTenantEvidencePath } from "@/lib/data/evidence";

const EVIDENCE_BUCKET = "evidence";
/** Beyond this the pack would be too slow to build; the rest are listed as not included. */
export const PACK_MAX_BYTES = 250 * 1024 * 1024;

export async function downloadEvidenceFiles(
  tenantId: string,
  paths: string[],
  concurrency = 6
): Promise<Map<string, Uint8Array>> {
  const storage = createAdminClient().storage.from(EVIDENCE_BUCKET);
  const out = new Map<string, Uint8Array>();
  const queue = [...new Set(paths)].filter((p) => isTenantEvidencePath(tenantId, p));
  let total = 0;

  async function worker() {
    for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
      if (total >= PACK_MAX_BYTES) return;
      try {
        const { data, error } = await storage.download(path);
        if (error || !data) continue;
        const bytes = new Uint8Array(await data.arrayBuffer());
        total += bytes.length;
        if (total <= PACK_MAX_BYTES) out.set(path, bytes);
      } catch {
        // Missing file: it's marked "not included" in the pack's index.
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return out;
}

/**
 * Stores the finished pack in the tenant's folder (one file, overwritten each
 * time) and returns a short-lived download link. Vercel caps a function's
 * response at a few MB, and a pack with photos is far bigger — so the browser
 * downloads it from storage instead of from the function.
 */
export async function storePackAndSign(tenantId: string, zip: Uint8Array, fileName: string): Promise<string | null> {
  const storage = createAdminClient().storage.from(EVIDENCE_BUCKET);
  const path = `tenants/${tenantId}/exports/inspection-pack.zip`;
  const { error } = await storage.upload(path, zip, { contentType: "application/zip", upsert: true });
  if (error) {
    console.error("Storing the inspection pack failed:", error);
    return null;
  }
  const { data, error: signError } = await storage.createSignedUrl(path, 600, { download: fileName });
  if (signError || !data) return null;
  return data.signedUrl;
}
