// "Scanează" — the phone's shortcut for the most common field task: someone
// hands you a fresh certificate. Photograph it, say which obligation it is
// for, and GED attaches it and reads the new date off it for you to confirm.

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { listObligations } from "@/lib/data/obligations";
import { createTranslator } from "@/lib/i18n";
import { formatDataDate } from "@/lib/i18n/dates";
import { PageHeader } from "@/components/app/PageHeader";
import { ScanFlow, type ScanCandidate } from "@/components/app/ScanFlow";
import {
  applyCertificateExtractionAction,
  dismissCertificateExtractionAction,
  extractCertificateAction,
} from "@/app/dashboard/obligations/[id]/actions";
import { scanAttachAction } from "./actions";

export const dynamic = "force-dynamic";

const RANK = { overdue: 0, soon: 1, valid: 2 } as const;

export default async function ScanPage() {
  const ctx = await requireCtx();
  if (!hasPermission(ctx, "obligation.update")) redirect("/dashboard");
  const t = createTranslator(ctx.locale);

  const rows = await listObligations(ctx);
  // What you most likely just got a certificate for comes first: your own
  // overdue and soon-due items, then everyone's, then the rest by date.
  const candidates: ScanCandidate[] = rows
    .map((o) => ({
      id: o.id,
      title: o.title,
      meta: [o.subjectLabel, o.site?.name ?? o.area].filter(Boolean).join(" · "),
      date: formatDataDate(o.validUntil, ctx.locale),
      status: o.status,
      mine: o.ownerId === ctx.userId,
    }))
    // Stable sort over a list already ordered by date: rank by status, and
    // within each status put your own first.
    .sort((a, b) => RANK[a.status] * 2 + Number(!a.mine) - (RANK[b.status] * 2 + Number(!b.mine)));

  return (
    <>
      <PageHeader title={t("scan.title")} searchPlaceholder="" />
      <p className="pg-intro">{t("scan.intro")}</p>
      {ctx.isDemo ? (
        <section className="card">
          <p className="empty-filter">{t("ocr.demoTooltip")}</p>
        </section>
      ) : (
        <ScanFlow
          locale={ctx.locale}
          tenantId={ctx.tenantId}
          candidates={candidates}
          actions={{
            attach: scanAttachAction,
            read: extractCertificateAction,
            apply: applyCertificateExtractionAction,
            dismiss: dismissCertificateExtractionAction,
          }}
        />
      )}
    </>
  );
}
