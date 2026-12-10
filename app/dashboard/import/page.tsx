import Link from "next/link";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { createTranslator } from "@/lib/i18n";
import { ImportClient } from "./ImportClient";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  // Importing writes obligations — same gate as any other write path, plus
  // the demo tenant is read-only regardless of role.
  if (ctx.isDemo || !hasPermission(ctx, "obligation.create")) {
    redirect("/dashboard");
  }

  return (
    <div>
      <Link href="/dashboard/register" className="dash-back">
        {t("setup.backToDashboard")}
      </Link>
      <div style={{ marginTop: 16 }}>
        <ImportClient locale={ctx.locale} />
      </div>
    </div>
  );
}
