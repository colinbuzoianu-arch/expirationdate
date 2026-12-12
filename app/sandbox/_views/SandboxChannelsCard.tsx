"use client";

// Mirror of the settings page's Teams / Slack card. The address is checked by
// the product's own rule (lib/channels/url.ts) and the preview is built by
// the product's own builder from the sandbox register; nothing is sent.

import { useState, type FormEvent } from "react";
import { useSandbox } from "@/lib/sandbox/store";
import { parseWebhookUrl, webhookHint, type ChannelKind } from "@/lib/channels/url";
import { buildChannelDigest } from "@/lib/channels/message";
import { daysUntil } from "@/lib/domain/status";
import { ChannelPreview } from "@/components/app/ChannelPreview";

const PLACEHOLDER: Record<ChannelKind, string> = {
  teams: "https://….logic.azure.com/workflows/…",
  slack: "https://hooks.slack.com/services/…",
};

export function SandboxChannelsCard() {
  const sb = useSandbox();
  const { t, s, locale, state } = sb;
  const [hints, setHints] = useState<Record<ChannelKind, string | null>>({ teams: null, slack: null });
  const [drafts, setDrafts] = useState<Record<ChannelKind, string>>({ teams: "", slack: "" });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const now = new Date();
  const site = typeof window === "undefined" ? "https://getexpirationdate.com" : window.location.origin;
  const items = state.obligations
    .map((o) => {
      const validUntil = new Date(`${o.validUntil}T00:00:00Z`);
      return { title: o.title, validUntil, daysUntilExpiry: daysUntil(validUntil, now), url: `${site}${sb.href(`/obligations/${o.id}`)}` };
    })
    .filter((i) => i.daysUntilExpiry <= 60);
  const digest = buildChannelDigest({ locale, tenantName: state.tenant.name, siteUrl: site, items, test: testing });

  function connect(kind: ChannelKind, e: FormEvent) {
    e.preventDefault();
    const url = parseWebhookUrl(kind, drafts[kind]);
    if (!url) {
      setNotice(null);
      setError(t(kind === "teams" ? "channels.error.teamsUrl" : "channels.error.slackUrl"));
      return;
    }
    setHints((h) => ({ ...h, [kind]: webhookHint(url) }));
    setDrafts((d) => ({ ...d, [kind]: "" }));
    setError(null);
    setNotice(t("channels.saved", { channel: t(`channels.${kind}.name`) }));
  }

  return (
    <div className="detail-card" id="channels" style={{ marginTop: 16 }}>
      <div className="section-h">{t("channels.title")}</div>
      <p className="sec-sub">{t("channels.intro")}</p>
      <p className="renew-hint">{s.channelsSandboxNote}</p>
      {notice && <p className="alert-info">{notice}</p>}
      {error && <p className="alert-error">{error}</p>}
      <div className="chan-grid">
        <div className="chan-list">
          {(["teams", "slack"] as const).map((kind) => (
            <section key={kind} className="chan-row">
              <div className="chan-row-h">
                <h3>{t(`channels.${kind}.name`)}</h3>
                <span className={hints[kind] ? "chan-status on" : "chan-status"}>
                  {hints[kind] ? t("channels.connected") : t("channels.notConnected")}
                </span>
              </div>
              {hints[kind] && <p className="chan-hint mono">{hints[kind]}</p>}
              <form onSubmit={(e) => connect(kind, e)} className="chan-form">
                <label htmlFor={`sb-url-${kind}`}>{t(`channels.${kind}.label`)}</label>
                <div className="chan-input">
                  <input
                    id={`sb-url-${kind}`}
                    type="url"
                    required
                    autoComplete="off"
                    value={drafts[kind]}
                    onChange={(e) => setDrafts((d) => ({ ...d, [kind]: e.target.value }))}
                    placeholder={PLACEHOLDER[kind]}
                    className="field-input"
                  />
                  <button type="submit" className="btn btn-sm">
                    {hints[kind] ? t("channels.replace") : t("channels.connect")}
                  </button>
                </div>
                <p className="renew-hint">{t(`channels.${kind}.howto`)}</p>
              </form>
              {hints[kind] && (
                <div className="chan-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => {
                      setTesting(true);
                      setError(null);
                      setNotice(`${t("channels.testSent", { channel: t(`channels.${kind}.name`) })} ${s.channelsSandboxNote}`);
                    }}
                  >
                    {t("channels.test")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => {
                      setHints((h) => ({ ...h, [kind]: null }));
                      setTesting(false);
                      setError(null);
                      setNotice(t("channels.removed", { channel: t(`channels.${kind}.name`) }));
                    }}
                  >
                    {t("channels.disconnect")}
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>
        <ChannelPreview digest={digest} title={t("channels.preview")} />
      </div>
    </div>
  );
}
