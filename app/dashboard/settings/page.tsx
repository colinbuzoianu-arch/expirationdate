import Link from "next/link";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { getTenant } from "@/lib/data/tenants";
import { updateSettingsAction } from "./actions";
import { createTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  if (!hasPermission(ctx, "tenant.settings")) {
    redirect("/dashboard");
  }

  const tenant = await getTenant(ctx);

  return (
    <div>
      <Link href="/dashboard/register" className="dash-back">
        {t("detail.back")}
      </Link>

      {searchParams.error && (
        <p className="alert-error" style={{ marginTop: 16 }}>
          {searchParams.error}
        </p>
      )}

      <div className="detail-card" style={{ marginTop: 16 }}>
        <div className="section-h">{t("settings.title")}</div>
        <form action={updateSettingsAction}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
            <input
              type="checkbox"
              id="alertsEnabled"
              name="alertsEnabled"
              defaultChecked={tenant.alertsEnabled}
              style={{ width: 16, height: 16 }}
            />
            <label htmlFor="alertsEnabled">{t("settings.alertsEnabled")}</label>
          </div>

          <div style={{ marginBottom: 18, maxWidth: 360 }}>
            <label htmlFor="alertRecipient">{t("settings.alertRecipient")}</label>
            <input
              type="email"
              id="alertRecipient"
              name="alertRecipient"
              defaultValue={tenant.alertRecipient ?? ""}
              placeholder={t("settings.alertRecipientPlaceholder")}
              className="field-input"
              style={{ marginTop: 6 }}
            />
            <p className="renew-hint">{t("settings.alertRecipientHelp")}</p>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn">
              {t("settings.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
