"use client";

// Mirror of app/dashboard/settings/page.tsx. The alert threshold is what
// drives the amber band on the register, so changing it here visibly
// repaints the traffic light on the way back — worth showing.

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSandbox, can } from "@/lib/sandbox/store";
import { buildDigests } from "@/lib/alerts/digest";
import { digestEmail } from "@/lib/email/digest";
import { statusDateRange } from "@/lib/domain/status";
import { fill } from "@/lib/sandbox/t";
import { SandboxChannelsCard } from "./SandboxChannelsCard";

export function SettingsView() {
  const sb = useSandbox();
  const { t, s, base } = sb;
  const { tenant, role } = sb.state;

  const [alertsEnabled, setAlertsEnabled] = useState(tenant.alertsEnabled);
  const [alertRecipient, setAlertRecipient] = useState(tenant.alertRecipient);
  const [saved, setSaved] = useState(false);
  const [previewFor, setPreviewFor] = useState<string>(sb.state.members[0]?.id ?? "");

  // The real Monday email, built by the real builder from the sandbox's
  // register — what this person would find in their inbox next Monday.
  const preview = useMemo(() => {
    const now = new Date();
    const soonEnd = statusDateRange("soon", now, tenant.expiringSoonDays).lt as Date;
    const items = sb.state.obligations
      .map((o) => ({
        id: o.id,
        title: o.title,
        type: o.type,
        subjectLabel: o.subjectLabel,
        siteName: sb.siteName(o.siteId),
        validUntil: new Date(`${o.validUntil}T00:00:00Z`),
        ownerId: o.ownerId,
      }))
      .filter((i) => i.validUntil < soonEnd)
      .sort((a, b) => a.validUntil.getTime() - b.validUntil.getTime());
    const digests = buildDigests(
      [
        {
          id: "sandbox",
          name: tenant.name,
          locale: sb.locale,
          expiringSoonDays: tenant.expiringSoonDays,
          members: sb.state.members.map((m) => ({ userId: m.id, email: m.email, name: m.name || null, role: m.role })),
          items,
        },
      ],
      now
    );
    const d = digests.find((x) => x.userId === previewFor);
    return d ? digestEmail(d, now, "#") : null;
  }, [sb, tenant, previewFor]);
  const previewName = sb.memberLabel(previewFor) ?? "";

  if (!can(role, "tenant.settings")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{s.viewerBlocked}</p>
        <Link href={sb.href("/register")} className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link href={sb.href("/register")} className="dash-back">
        {t("detail.back")}
      </Link>

      {saved && (
        <p className="alert-info" style={{ marginTop: 16 }}>
          {s.settingsSaved}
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

      <SandboxChannelsCard />

      <div className="detail-card" style={{ marginTop: 16 }}>
        <div className="section-h">{s.digestPreviewTitle}</div>
        <p className="renew-hint" style={{ marginBottom: 12 }}>{s.digestPreviewIntro}</p>
        <label htmlFor="digest-for" className="sr-only">
          {s.digestPreviewFor}
        </label>
        <select
          id="digest-for"
          value={previewFor}
          onChange={(e) => setPreviewFor(e.target.value)}
          className="field-input"
          style={{ maxWidth: 360, marginBottom: 14 }}
        >
          {sb.state.members.map((m) => (
            <option key={m.id} value={m.id}>
              {s.digestPreviewFor} {m.name || m.email}
            </option>
          ))}
        </select>
        {preview ? (
          <>
            <p className="mono" style={{ fontSize: 12.5, marginBottom: 8 }}>{preview.subject}</p>
            {/* sandbox="": the preview's links point at the real app; inert here. */}
            <iframe title={preview.subject} srcDoc={preview.html} sandbox="" className="digest-frame" />
          </>
        ) : (
          <p className="empty-filter">{fill(s.digestPreviewNone, { name: previewName })}</p>
        )}
      </div>
    </div>
  );
}
