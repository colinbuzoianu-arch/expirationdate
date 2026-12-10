import Link from "next/link";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { getTenant } from "@/lib/data/tenants";
import { listCatalogueObligations } from "@/lib/data/obligations";
import { matchCatalogue } from "@/lib/catalogue/matcher";
import { getCatalogue } from "@/lib/catalogue";
import type { IntakeAnswers } from "@/lib/catalogue/types";
import { SetupClient } from "./SetupClient";
import { createTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  // Building the register writes obligations — same gate as any other
  // write path, except for the demo tenant: its membership is always
  // VIEWER, but it must still reach this page for the read-only "how the
  // register was built" view below. Demo writes are blocked separately —
  // demoProposals is never editable, and the confirm action goes through
  // mutate(), which rejects any write against a demo tenant regardless of
  // role.
  if (!hasPermission(ctx, "obligation.create") && !ctx.isDemo) {
    redirect("/dashboard");
  }

  const tenant = await getTenant(ctx);
  const initialAnswers = (tenant.intakeAnswers as unknown as IntakeAnswers | null) ?? null;
  const existing = ctx.isDemo ? [] : await listCatalogueObligations(ctx);

  let demoProposals = null;
  if (ctx.isDemo && initialAnswers) {
    demoProposals = matchCatalogue(initialAnswers, getCatalogue(initialAnswers.country));
  }

  return (
    <div>
      <Link href="/dashboard/register" className="dash-back">
        {t("setup.backToDashboard")}
      </Link>
      <div style={{ marginTop: 16 }}>
        <SetupClient
          isDemo={ctx.isDemo}
          initialAnswers={initialAnswers}
          existingCount={existing.length}
          demoProposals={demoProposals}
          tenantCountry={tenant.country}
          locale={ctx.locale}
        />
      </div>
    </div>
  );
}
