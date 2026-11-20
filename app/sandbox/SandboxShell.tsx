"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { TagGlyph } from "@/components/TagGlyph";
import { SandboxProvider, useSandbox, can } from "@/lib/sandbox/store";
import type { SandboxRole } from "@/lib/sandbox/seed";
import { t, SANDBOX_RO } from "@/lib/sandbox/t";

const ROLES: SandboxRole[] = ["ADMIN", "MANAGER", "VIEWER"];

function Chrome({ children }: { children: ReactNode }) {
  const { state, setRole, reset } = useSandbox();
  const router = useRouter();
  const pathname = usePathname();
  const role = state.role;

  const canCreate = can(role, "obligation.create");
  const canSettings = can(role, "tenant.settings");

  function onReset() {
    if (window.confirm(SANDBOX_RO.resetConfirm)) {
      reset();
      router.push("/sandbox");
    }
  }

  return (
    <div className="dash sandbox">
      <div className="wrap">
        <div className="dash-head">
          <Link href="/sandbox" className="dash-title">
            <TagGlyph />
            {t("nav.title")}
          </Link>
          <div className="dash-actions">
            {canCreate && (
              <Link href="/sandbox/setup" className="btn">
                {t("setup.title")}
              </Link>
            )}
            {canCreate && (
              <Link href="/sandbox/new" className="dash-back">
                {t("nav.newObligation")}
              </Link>
            )}
            {canCreate && (
              <Link href="/sandbox/import" className="dash-back">
                {t("nav.import")}
              </Link>
            )}
            {canSettings && (
              <Link href="/sandbox/settings" className="dash-back">
                {t("nav.settings")}
              </Link>
            )}
            <Link href="/ro" className="dash-back">
              {t("nav.back")}
            </Link>
          </div>
        </div>

        <div className="demo-banner sandbox-banner">
          <b>{SANDBOX_RO.bannerTitle}</b>
          <span>{SANDBOX_RO.bannerBody}</span>
          <a href="mailto:contact@verumsell.com">{SANDBOX_RO.bannerCta}</a>
        </div>

        <div className="sandbox-controls">
          <div className="sandbox-roles">
            <span className="srl">{SANDBOX_RO.roleLabel}</span>
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={"tab" + (role === r ? " on" : "")}
                aria-pressed={role === r}
              >
                {SANDBOX_RO.role[r]}
              </button>
            ))}
            <span className="srh">{SANDBOX_RO.roleHint}</span>
          </div>
          <button type="button" onClick={onReset} className="dash-back sandbox-reset">
            {SANDBOX_RO.reset}
          </button>
        </div>

        {/* The export view keys off the pathname so the print stylesheet can
            drop the chrome above without a second layout. */}
        <div data-sandbox-view={pathname === "/sandbox/export" ? "export" : "app"}>{children}</div>
      </div>
    </div>
  );
}

export function SandboxShell({ children }: { children: ReactNode }) {
  return (
    <SandboxProvider>
      <Chrome>{children}</Chrome>
    </SandboxProvider>
  );
}
