"use client";

// Mirror of app/dashboard/settings/page.tsx. The alert threshold is what
// drives the amber band on the register, so changing it here visibly
// repaints the traffic light on the way back — worth showing.

import Link from "next/link";
import { useState } from "react";
import { useSandbox, can } from "@/lib/sandbox/store";
import { t, SANDBOX_RO } from "@/lib/sandbox/t";

export default function SandboxSettingsPage() {
  const sb = useSandbox();
  const { tenant, role } = sb.state;

  const [alertsEnabled, setAlertsEnabled] = useState(tenant.alertsEnabled);
  const [alertRecipient, setAlertRecipient] = useState(tenant.alertRecipient);
  const [saved, setSaved] = useState(false);

  if (!can(role, "tenant.settings")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{SANDBOX_RO.viewerBlocked}</p>
        <Link href="/sandbox" className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link href="/sandbox" className="dash-back">
        {t("detail.back")}
      </Link>

      {saved && (
        <p className="alert-info" style={{ marginTop: 16 }}>
          {SANDBOX_RO.settingsSaved}
        </p>
      )}

      <div className="detail-card" style={{ marginTop: 16 }}>
        <div className="section-h">{t("settings.title")}</div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sb.updateSettings({ alertsEnabled, alertRecipient });
            setSaved(true);
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
            <input
              type="checkbox"
              id="alertsEnabled"
              checked={alertsEnabled}
              onChange={(e) => setAlertsEnabled(e.target.checked)}
              style={{ width: 16, height: 16 }}
            />
            <label htmlFor="alertsEnabled">{t("settings.alertsEnabled")}</label>
          </div>

          <div style={{ marginBottom: 18, maxWidth: 360 }}>
            <label htmlFor="alertRecipient">{t("settings.alertRecipient")}</label>
            <input
              type="email"
              id="alertRecipient"
              value={alertRecipient}
              onChange={(e) => setAlertRecipient(e.target.value)}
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
