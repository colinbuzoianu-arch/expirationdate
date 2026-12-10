"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { TagGlyph } from "@/components/TagGlyph";
import type { Locale } from "@/lib/i18n";
import { SandboxProvider, useSandbox, can } from "@/lib/sandbox/store";
import type { SandboxRole } from "@/lib/sandbox/seed";
import { SANDBOX_BASE } from "@/lib/sandbox/t";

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
  const { state, setRole, reset, t, s, locale, base, href, homeHref } = useSandbox();
  const router = useRouter();
  const pathname = usePathname();
  const role = state.role;

  const canCreate = can(role, "obligation.create");
  const canSettings = can(role, "tenant.settings");

  function onReset() {
    if (window.confirm(s.resetConfirm)) {
      reset();
      router.push(base);
    }
  }

  return (
    <div className="dash sandbox">
      <div className="wrap">
        <div className="dash-head">
          <Link href={href()} className="dash-title">
            <TagGlyph />
            {t("nav.title")}
          </Link>
          <div className="dash-actions">
            {canCreate && (
              <Link href={href("/setup")} className="btn">
                {t("setup.title")}
              </Link>
            )}
            {canCreate && (
              <Link href={href("/new")} className="dash-back">
                {t("nav.newObligation")}
              </Link>
            )}
            {canCreate && (
              <Link href={href("/import")} className="dash-back">
                {t("nav.import")}
              </Link>
            )}
            {canSettings && (
              <Link href={href("/settings")} className="dash-back">
                {t("nav.settings")}
              </Link>
            )}
            <Link href={homeHref} className="dash-back">
              {t("nav.back")}
            </Link>
            <SandboxLangs current={locale} label={s.langLabel} />
          </div>
        </div>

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
                {s.role[r]}
              </button>
            ))}
            <span className="srh">{s.roleHint}</span>
          </div>
          <button type="button" onClick={onReset} className="dash-back sandbox-reset">
            {s.reset}
          </button>
        </div>

        {/* The export view keys off the pathname so the print stylesheet can
            drop the chrome above without a second layout. */}
        <div data-sandbox-view={pathname === href("/export") ? "export" : "app"}>{children}</div>
      </div>
    </div>
  );
}

export function SandboxShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <SandboxProvider locale={locale}>
      <Chrome>{children}</Chrome>
    </SandboxProvider>
  );
}
