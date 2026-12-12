import type { ReactNode } from "react";
import Link from "next/link";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { countByStatus } from "@/lib/data/obligations";
import { listSites } from "@/lib/data/sites";
import { createTranslator } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";
import { AppShell, type NavItem } from "@/components/app/AppShell";
import { cookies } from "next/headers";
import { listNotifications } from "@/lib/data/notifications";
import { lastSeenOrDefault, unreadCount } from "@/lib/domain/notifications";
import { NOTIF_SEEN_COOKIE } from "@/lib/notifications/cookie";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  const now = new Date();
  const lastSeen = lastSeenOrDefault(cookies().get(NOTIF_SEEN_COOKIE)?.value, now);
  const [sites, counts, unread] = await Promise.all([
    listSites(ctx),
    countByStatus(ctx),
    // The bell must never take the whole app down with it.
    listNotifications(ctx, lastSeen, now)
      .then(unreadCount)
      .catch((err) => {
        console.error("Notification count failed:", err);
        return 0;
      }),
  ]);

  const canCreate = hasPermission(ctx, "obligation.create");
  const canExportAudit = hasPermission(ctx, "audit.export");
  const canManageSettings = hasPermission(ctx, "tenant.settings");
  const canManageTeam = hasPermission(ctx, "member.manage");

  // Only what exists gets a nav item, and only what this role may open —
  // which is also what caps the phone's bottom tab bar at four.
  const nav: NavItem[] = [
    {
      href: "/dashboard",
      label: t("nav.today"),
      icon: "today",
      badge: counts.overdue || undefined,
      badgeLabel: t("shell.overdueBadge", { count: counts.overdue }),
    },
    { href: "/dashboard/register", label: t("nav.register"), icon: "register" },
    // Third, so it is one of the phone's own tabs: it is the field task.
    ...(hasPermission(ctx, "obligation.update") && !ctx.isDemo
      ? [{ href: "/dashboard/scan", label: t("nav.scan"), icon: "scan" as const }]
      : []),
    { href: "/dashboard/subjects", label: t("nav.subjects"), icon: "subjects" },
    { href: "/dashboard/calendar", label: t("nav.calendar"), icon: "calendar" },
    ...(canExportAudit
      ? [{ href: "/dashboard/export/pdf", label: t("nav.auditReport"), icon: "report" as const }]
      : []),
    ...(canCreate && !ctx.isDemo
      ? [{ href: "/dashboard/import", label: t("nav.import"), icon: "import" as const }]
      : []),
    ...(canManageTeam
      ? [
          { href: "/dashboard/team", label: t("nav.team"), icon: "team" as const },
          { href: "/dashboard/privacy", label: t("nav.privacy"), icon: "privacy" as const },
        ]
      : []),
    ...(canManageSettings
      ? [{ href: "/dashboard/settings", label: t("nav.settings"), icon: "settings" as const }]
      : []),
  ];

  return (
    <AppShell
      rootHref="/dashboard"
      tenantName={ctx.tenantName}
      sitesLabel={plural(t, ctx.locale, "shell.sites", sites.length)}
      userName={ctx.userName ?? ctx.userEmail}
      roleLabel={t(`role.${ctx.role}`)}
      nav={nav}
      navLabel={t("shell.navLabel")}
      moreLabel={t("shell.more")}
      bell={{
        href: "/dashboard/notifications",
        label: t("nav.notifications"),
        count: unread,
        countLabel: t("notif.badge", { count: unread }),
      }}
      banner={
        ctx.isDemo ? (
          <div className="demo-banner">
            <b>{t("demo.title")}</b>
            <span>{t("demo.body")}</span>
            <a href="mailto:contact@verumsell.com">{t("demo.cta")}</a>
          </div>
        ) : null
      }
      footer={
        <>
          <Link href="/">{t("nav.back")}</Link>
          <form action="/auth/signout" method="post">
            <button type="submit">{t("nav.signOut")}</button>
          </form>
        </>
      }
    >
      {children}
    </AppShell>
  );
}
