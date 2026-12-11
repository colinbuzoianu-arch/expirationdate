/**
 * The one place the evidence storage path convention is defined:
 * tenants/{tenantId}/obligations/{obligationId}/{fileId}-{filename}
 *
 * The filename is sanitised — not just for tidiness, but because it lands
 * directly in a Supabase Storage object key. An unsanitised name containing
 * "/" or ".." could otherwise let an upload write outside the intended
 * obligation folder within the same tenant path.
 */
export function evidencePath(
  tenantId: string,
  obligationId: string,
  fileId: string,
  filename: string
): string {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
  return `tenants/${tenantId}/obligations/${obligationId}/${fileId}-${safe}`;
}

/**
 * One file shared by several obligations — the bulk "attach to all" in the
 * register: tenants/{tenantId}/shared/{fileId}-{filename}. Still inside the
 * tenant's folder, so the storage policies (keyed on the second path
 * segment) treat it exactly like any other evidence file of this tenant.
 */
export function sharedEvidencePath(tenantId: string, fileId: string, filename: string): string {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
  return `tenants/${tenantId}/shared/${fileId}-${safe}`;
}
