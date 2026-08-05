// Shared data-gathering for both export formats (CSV register, PDF audit
// report) — one place fetches and shapes the data, lib/export/csv.ts and
// lib/export/pdf.tsx only format it.

import type { Ctx } from "@/lib/auth/ctx";
import type { Status } from "@/lib/domain/status";
import { listObligations } from "@/lib/data/obligations";
import { listAuditLog } from "@/lib/data/audit";
import { listSites } from "@/lib/data/sites";
import { getTenant } from "@/lib/data/tenants";
import { findCatalogueEntry } from "@/lib/catalogue";
import { summarizeAudit } from "@/lib/domain/auditSummary";

export interface ExportObligation {
  id: string;
  title: string;
  type: string;
  subjectLabel: string;
  area: string | null;
  ownerLabel: string | null;
  legalBasis: string | null;
  validFrom: Date | null;
  validUntil: Date;
  status: Status;
  recurrence: string | null;
  catalogueId: string | null;
}

export async function gatherExportObligations(ctx: Ctx): Promise<ExportObligation[]> {
  const obligations = await listObligations(ctx);
  return obligations.map((o) => ({
    id: o.id,
    title: o.title,
    type: o.type,
    subjectLabel: o.subjectLabel,
    area: o.area,
    ownerLabel: o.owner?.name ?? o.owner?.email ?? null,
    legalBasis: o.catalogueId ? findCatalogueEntry(o.catalogueId)?.legalBasis ?? null : null,
    validFrom: o.validFrom,
    validUntil: o.validUntil,
    status: o.status,
    recurrence: o.recurrence,
    catalogueId: o.catalogueId,
  }));
}

export interface ExportAuditEntry {
  timestamp: Date;
  actorLabel: string;
  summary: string;
}

/**
 * Full tenant audit history, grouped by obligation — the compliance report
 * has to be complete, so this deliberately overrides listAuditLog()'s
 * default 50-row cap (that default exists for the UI's paginated view, not
 * for an export whose entire point is "everything that ever happened").
 */
export async function gatherAuditTrailByObligation(ctx: Ctx): Promise<Map<string, ExportAuditEntry[]>> {
  const entries = await listAuditLog(ctx, { entity: "Obligation", take: 10_000 });

  const byObligation = new Map<string, ExportAuditEntry[]>();
  for (const entry of entries) {
    const arr = byObligation.get(entry.entityId) ?? [];
    arr.push({
      timestamp: entry.createdAt,
      actorLabel: entry.actor?.name ?? entry.actor?.email ?? "system",
      summary: summarizeAudit(entry),
    });
    byObligation.set(entry.entityId, arr);
  }
  // listAuditLog orders newest-first (for the UI feed); the report reads
  // top-to-bottom as a timeline, so each obligation's entries are reversed.
  for (const arr of byObligation.values()) arr.reverse();
  return byObligation;
}

export interface ExportHeader {
  tenantName: string;
  siteName: string;
  exportedAt: Date;
  isDemo: boolean;
}

/** "Site name" only makes sense unambiguously for a single-site tenant; multi-site tenants get a neutral label rather than picking one arbitrarily. */
export async function gatherExportHeader(ctx: Ctx): Promise<ExportHeader> {
  const [tenant, sites] = await Promise.all([getTenant(ctx), listSites(ctx)]);
  const siteName = sites.length === 1 ? sites[0].name : sites.length === 0 ? "—" : "All sites";

  return {
    tenantName: tenant.name,
    siteName,
    exportedAt: new Date(),
    isDemo: ctx.isDemo,
  };
}
