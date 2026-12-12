import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { buildExport, findPersonalData, recordExport, subjectRef } from "@/lib/data/privacy";
import { friendlyMessage } from "@/lib/actions/errors";

export const dynamic = "force-dynamic";

/**
 * The Art. 15/20 export as a download: everything this tenant holds about
 * one person, as one JSON file. ADMIN-only; the export itself is recorded in
 * the audit trail (counts and a one-way reference, never the name).
 */
export async function GET(request: Request) {
  const ctx = await requireCtx();
  if (!hasPermission(ctx, "member.manage")) {
    return new Response("Forbidden", { status: 403 });
  }

  const url = new URL(request.url);
  try {
    const match = await findPersonalData(ctx, {
      name: url.searchParams.get("name") ?? undefined,
      email: url.searchParams.get("email") ?? undefined,
    });
    const body = buildExport(match, ctx.tenantName, new Date());
    await recordExport(ctx, match);

    return new Response(JSON.stringify(body, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="ged-export-${subjectRef(match.query)}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return new Response(friendlyMessage(err, ctx.locale), { status: 400 });
  }
}
