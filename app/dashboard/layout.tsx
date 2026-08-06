import type { ReactNode } from "react";
import Link from "next/link";
import { TagGlyph } from "@/components/TagGlyph";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { createTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  const canCreate = hasPermission(ctx, "obligation.create");
  const canManageSettings = hasPermission(ctx, "tenant.settings");

  return (
    <div className="dash">
      <div className="wrap">
        <div className="dash-head">
          <div className="dash-title">
            <TagGlyph />
            {t("nav.title")}
          </div>
          <div className="dash-actions">
            {(canCreate || ctx.isDemo) && (
              <Link href="/dashboard/setup" className="dash-back">
                {ctx.isDemo ? t("nav.setupDemo") : t("setup.title")}
              </Link>
            )}
            {canCreate && (
              <Link href="/dashboard/new" className="dash-back">
                {t("nav.newObligation")}
              </Link>
            )}
            {canCreate && !ctx.isDemo && (
              <Link href="/dashboard/import" className="dash-back">
                {t("nav.import")}
              </Link>
            )}
            {canManageSettings && (
              <Link href="/dashboard/settings" className="dash-back">
                {t("nav.settings")}
              </Link>
            )}
            <Link href="/" className="dash-back">
              {t("nav.back")}
            </Link>
            <form action="/auth/signout" method="post">
              <button type="submit" className="dash-back">
                {t("nav.signOut")}
              </button>
            </form>
          </div>
        </div>

        {ctx.isDemo && (
          <div className="demo-banner">
            <b>{t("demo.title")}</b>
            <span>{t("demo.body")}</span>
            <a href="mailto:contact@verumsell.com">{t("demo.cta")}</a>
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
