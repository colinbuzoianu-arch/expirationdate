"use client";

// The sandbox wears the same shell as the product — it is the sales demo, so
// a visitor should be looking at the real thing. Everything sandbox-specific
// (the banner, the role switcher, the reset, the RO/DE/EN switch) hangs off
// AppShell's slots rather than being a second layout.

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";
import { countStatuses } from "@/lib/domain/today";
import { plural } from "@/lib/i18n/plural";
import { SandboxProvider, useSandbox, can } from "@/lib/sandbox/store";
import type { SandboxRole } from "@/lib/sandbox/seed";
import { SANDBOX_BASE } from "@/lib/sandbox/t";
import { AppShell, type NavItem } from "@/components/app/AppShell";
import { unreadCount } from "@/lib/domain/notifications";

const SANDBOX_LOCALES: Locale[] = ["ro", "de", "en"];
const LOCALE_LABEL: Record<Locale, string> = { ro: "RO", de: "DE", en: "EN" };

/** RO / DE / EN, linking between the three sandboxes. A plain link, not the
 *  landing pages' LangSwitcher: switching sandbox means a fresh seed in the
 *  other language, and each one keeps its own sessionStorage. */
function SandboxLangs({ current, label }: { current: Locale; label: string }) {
  return (
    <span className="langs sandbox-langs" role="group" aria-label={label}>
      {SANDBOX_LOCALES.map((l, i) => (
        <span key={l}>
          {i > 0 && " · "}
          {l === current ? (
            <b aria-current="true">{LOCALE_LABEL[l]}</b>
          ) : (
            <Link href={SANDBOX_BASE[l]}>{LOCALE_LABEL[l]}</Link>
          )}
        </span>
      ))}
    </span>
  );
}

const ROLES: SandboxRole[] = ["ADMIN", "MANAGER", "VIEWER"];

function Chrome({ children }: { children: ReactNode }) {
  const sb = useSandbox();
  const { state, rows, setRole, reset, t, s, locale, base, href, homeHref } = sb;
  const router = useRouter();
  const role = state.role;

  const counts = countStatuses(rows, new Date(), state.tenant.expiringSoonDays);
  const unread = unreadCount(sb.notifications());

  function onReset() {
    if (window.confirm(s.resetConfirm)) {
      reset();
      router.push(base);
    }
  }

  const nav: NavItem[] = [
    {
      href: base,
      label: t("nav.today"),
      icon: "today",
      badge: counts.overdue || undefined,
      badgeLabel: t("shell.overdueBadge", { count: counts.overdue }),
    },
    { href: href("/register"), label: t("nav.register"), icon: "register" },
    ...(can(role, "obligation.update")
      ? [{ href: href("/scan"), label: t("nav.scan"), icon: "scan" as const }]
      : []),
    { href: href("/subjects"), label: t("nav.subjects"), icon: "subjects" },
    { href: href("/calendar"), label: t("nav.calendar"), icon: "calendar" },
    ...(can(role, "audit.export")
      ? [{ href: href("/inspection"), label: t("nav.inspection"), icon: "report" as const }]
      : []),
    ...(can(role, "obligation.create")
      ? [{ href: href("/import"), label: t("nav.import"), icon: "import" as const }]
      : []),
    ...(can(role, "member.manage")
      ? [
          { href: href("/team"), label: t("nav.team"), icon: "team" as const },
          { href: href("/privacy"), label: t("nav.privacy"), icon: "privacy" as const },
        ]
      : []),
    ...(can(role, "tenant.settings")
      ? [{ href: href("/settings"), label: t("nav.settings"), icon: "settings" as const }]
      : []),
  ];

  return (
    <AppShell
      rootHref={base}
      tenantName={state.tenant.name}
      sitesLabel={plural(t, locale, "shell.sites", state.sites.length)}
      userName={
        state.members.find((m) => m.role === role)?.name ?? state.members[0]?.name ?? "—"
      }
      roleLabel={t(`role.${role}`)}
      nav={nav}
      navLabel={t("shell.navLabel")}
      moreLabel={t("shell.more")}
      bell={{
        href: href("/notifications"),
        label: t("nav.notifications"),
        count: unread,
        countLabel: t("notif.badge", { count: unread }),
      }}
      banner={
        <>
          <div className="demo-banner sandbox-banner">
            <b>{s.bannerTitle}</b>
            <span>{s.bannerBody}</span>
            <a href="mailto:contact@verumsell.com">{s.bannerCta}</a>
          </div>

          <div className="sandbox-controls">
            <div className="sandbox-roles">
              <span className="srl">{s.roleLabel}</span>
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={"tab" + (role === r ? " on" : "")}
                  aria-pressed={role === r}
                >
                  {t(`role.${r}`)}
                </button>
              ))}
              <span className="srh">{s.roleHint}</span>
            </div>
            <button type="button" onClick={onReset} className="dash-back sandbox-reset">
              {s.reset}
            </button>
          </div>
        </>
      }
      footer={
        <>
          <Link href={homeHref}>{t("nav.back")}</Link>
          <SandboxLangs current={locale} label={s.langLabel} />
        </>
      }
    >
      {children}
    </AppShell>
  );
}

export function SandboxShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <SandboxProvider locale={locale}>
      <Chrome>{children}</Chrome>
    </SandboxProvider>
  );
}
