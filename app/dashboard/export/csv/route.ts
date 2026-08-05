import { NextResponse } from "next/server";
import { requireCtx } from "@/lib/auth/session";
import { gatherExportObligations } from "@/lib/export/data";
import { buildRegisterCsv } from "@/lib/export/csv";
import { formatDate } from "@/lib/domain/format";

// A Route Handler, not a Server Action — a Server Action can't set
// Content-Disposition or hand back a raw file body, which a browser
// download link needs. Available to every role: obligation.export is
// granted to VIEWER too (see lib/auth/rbac.ts).
export async function GET() {
  const ctx = await requireCtx();
  const rows = await gatherExportObligations(ctx);
  const csv = buildRegisterCsv(rows);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ged-register-${formatDate(new Date())}.csv"`,
    },
  });
}
