import { NextResponse } from "next/server";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { createTranslator } from "@/lib/i18n";
import { listInspectionObligations } from "@/lib/data/inspection";
import { gatherExportObligations } from "@/lib/export/data";
import { buildRegisterCsv } from "@/lib/export/csv";
import { renderAuditPdf } from "@/lib/export/pdf";
import { buildInspectionPack } from "@/lib/export/inspection";
import { downloadEvidenceFiles, storePackAndSign } from "@/lib/storage/download";

export const dynamic = "force-dynamic";
// Fetching every evidence file takes a while for a big register.
export const maxDuration = 60;

/** Small packs go straight back; anything bigger is served from storage (Vercel's response limit). */
const DIRECT_LIMIT = 4 * 1024 * 1024;

export async function GET(req: Request) {
  const ctx = await requireCtx();
  if (!hasPermission(ctx, "audit.export")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const t = createTranslator(ctx.locale);
  const back = new URL("/dashboard/inspection", req.url);

  try {
    const [rows, csvRows, pdf] = await Promise.all([
      listInspectionObligations(ctx),
      gatherExportObligations(ctx),
      renderAuditPdf(ctx),
    ]);
    const files = await downloadEvidenceFiles(
      ctx.tenantId,
      rows.flatMap((r) => r.evidence.map((e) => e.storagePath))
    );
    const now = new Date();
    const { zip, fileName } = buildInspectionPack({
      locale: ctx.locale,
      tenantName: ctx.tenantName,
      now,
      registerCsv: buildRegisterCsv(csvRows),
      report: { bytes: new Uint8Array(pdf), extension: "pdf" },
      obligations: rows.map((r) => ({
        title: r.title,
        subjectLabel: r.subjectLabel,
        validUntil: r.validUntil,
        status: r.status,
        evidence: r.evidence.map((e) => ({
          fileName: e.fileName,
          uploadedAt: e.uploadedAt,
          sha256: e.sha256,
          bytes: files.get(e.storagePath) ?? null,
        })),
      })),
    });

    if (zip.length <= DIRECT_LIMIT) {
      return new NextResponse(new Blob([zip as BlobPart], { type: "application/zip" }), {
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": `attachment; filename="${fileName}"`,
          "Cache-Control": "no-store",
        },
      });
    }
    const url = await storePackAndSign(ctx.tenantId, zip, fileName);
    if (url) return NextResponse.redirect(url, 303);
  } catch (err) {
    console.error("Building the inspection pack failed:", err);
  }
  back.searchParams.set("error", t("inspection.error.failed"));
  return NextResponse.redirect(back, 303);
}
