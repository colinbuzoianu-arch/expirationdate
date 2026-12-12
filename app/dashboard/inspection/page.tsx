// "Inspector at the door": the readiness check and the one-click pack.
// ADMIN/MANAGER, like the audit report it contains.

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { createTranslator } from "@/lib/i18n";
import { getInspectionReadiness } from "@/lib/data/inspection";
import { PageHeader } from "@/components/app/PageHeader";
import { InspectionPanel } from "@/components/app/InspectionPanel";
import { PackDownloadLink } from "@/components/app/PackDownloadLink";

export const dynamic = "force-dynamic";

export default async function InspectionPage({ searchParams }: { searchParams: { error?: string } }) {
  const ctx = await requireCtx();
  if (!hasPermission(ctx, "audit.export")) redirect("/dashboard");
  const t = createTranslator(ctx.locale);
  const readiness = await getInspectionReadiness(ctx);

  return (
    <>
      <PageHeader title={t("inspection.title")} searchPlaceholder="" />
      <p className="pg-intro">{t("inspection.intro")}</p>
      {searchParams.error && <p className="alert-error">{searchParams.error}</p>}
      <InspectionPanel
        locale={ctx.locale}
        readiness={readiness}
        download={
          <PackDownloadLink
            href="/dashboard/inspection/pack"
            label={t("inspection.download")}
            busyLabel={t("inspection.preparing")}
          />
        }
        singleFiles={
          <>
            <a href="/dashboard/export/pdf">{t("export.pdf")}</a> · <a href="/dashboard/export/csv">{t("export.csv")}</a>
          </>
        }
      />
    </>
  );
}
