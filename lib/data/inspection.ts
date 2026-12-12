// Data for the inspection pack (lib/export/inspection.ts). Read-only and
// tenant-scoped; ADMIN/MANAGER only, like the audit report it contains.

import { db } from "@/lib/db";
import { can } from "@/lib/auth/rbac";
import type { Ctx } from "@/lib/auth/ctx";
import { deriveStatus } from "@/lib/domain/status";
import { computeReadiness } from "@/lib/export/inspection";

export async function listInspectionObligations(ctx: Ctx) {
  can(ctx, "audit.export");
  const now = new Date();
  const rows = await db.obligation.findMany({
    where: { tenantId: ctx.tenantId },
    orderBy: { validUntil: "asc" },
    select: {
      id: true,
      title: true,
      subjectLabel: true,
      validUntil: true,
      evidence: {
        orderBy: { uploadedAt: "asc" },
        select: { fileName: true, storagePath: true, sha256: true, uploadedAt: true },
      },
    },
  });
  return rows.map((r) => ({ ...r, status: deriveStatus(r.validUntil, now, ctx.expiringSoonDays) }));
}

export async function getInspectionReadiness(ctx: Ctx) {
  const rows = await listInspectionObligations(ctx);
  return computeReadiness(rows.map((r) => ({ ...r, evidenceCount: r.evidence.length })));
}
