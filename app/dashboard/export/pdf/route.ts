import { NextResponse } from "next/server";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { renderAuditPdf } from "@/lib/export/pdf";
import { formatDate } from "@/lib/domain/format";

// A Route Handler, not a Server Action — same reasoning as the CSV route.
// ADMIN/MANAGER only: the audit trail includes who changed what and when,
// which is more sensitive than the register itself.
export async function GET() {
  const ctx = await requireCtx();

  if (!hasPermission(ctx, "audit.export")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const buffer = await renderAuditPdf(ctx);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="ged-audit-report-${formatDate(new Date())}.pdf"`,
    },
  });
}
