import { NextResponse } from "next/server";
import { requireCtx } from "@/lib/auth/session";
import { getGeneratedDocument } from "@/lib/data/documents";

/** Downloadable Markdown — the individual document, not a PDF (Phase 4B's PDF covers the register, not single drafts). */
export async function GET(request: Request, { params }: { params: { docId: string } }) {
  const ctx = await requireCtx();
  const doc = await getGeneratedDocument(ctx, params.docId);

  const safeFileName =
    doc.title
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 80) || "document";

  return new NextResponse(doc.content, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeFileName}.md"`,
    },
  });
}
