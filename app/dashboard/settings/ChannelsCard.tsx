// Teams / Slack on the settings page: connect with a pasted webhook address,
// send a test, disconnect. Plain forms posting server actions. The address
// is never shown back — only a hint of it (lib/data/channels.ts).

import { createTranslator, type Locale } from "@/lib/i18n";
import type { ChannelState } from "@/lib/data/channels";
import type { ChannelDigest } from "@/lib/channels/message";
import type { ChannelKind } from "@/lib/channels/url";
import { ChannelPreview } from "@/components/app/ChannelPreview";
import { connectChannelAction, disconnectChannelAction, testChannelAction } from "./channelActions";

const PLACEHOLDER: Record<ChannelKind, string> = {
  teams: "https://….logic.azure.com/workflows/…",
  slack: "https://hooks.slack.com/services/…",
};

export function ChannelsCard({
  locale,
  state,
  preview,
  readOnly,
}: {
  locale: Locale;
  state: ChannelState;
  preview: ChannelDigest;
  readOnly: boolean;
}) {
  const t = createTranslator(locale);
  return (
    <div className="detail-card" id="channels">
      <div className="section-h">{t("channels.title")}</div>
      <p className="sec-sub">{t("channels.intro")}</p>
      {!state.available && <p className="alert-error">{t("channels.error.unavailable")}</p>}
      <div className="chan-grid">
        <div className="chan-list">
          {(["teams", "slack"] as const).map((kind) => {
            const current = state[kind];
            return (
              <section key={kind} className="chan-row">
                <div className="chan-row-h">
                  <h3>{t(`channels.${kind}.name`)}</h3>
                  <span className={current?.readable ? "chan-status on" : "chan-status"}>
                    {current?.readable ? t("channels.connected") : t("channels.notConnected")}
                  </span>
                </div>
                {current && <p className="chan-hint mono">{current.hint}</p>}
                {current && !current.readable && <p className="alert-error">{t("channels.unreadable")}</p>}
                {!readOnly && state.available && (
                  <>
                    <form action={connectChannelAction} className="chan-form">
                      <input type="hidden" name="kind" value={kind} />
                      <label htmlFor={`url-${kind}`}>{t(`channels.${kind}.label`)}</label>
                      <div className="chan-input">
                        <input
                          id={`url-${kind}`}
                          name="url"
                          type="url"
                          required
                          autoComplete="off"
                          placeholder={PLACEHOLDER[kind]}
                          className="field-input"
                        />
                        <button type="submit" className="btn btn-sm">
                          {current ? t("channels.replace") : t("channels.connect")}
                        </button>
                      </div>
                      <p className="renew-hint">{t(`channels.${kind}.howto`)}</p>
                    </form>
                    {current?.readable && (
                      <div className="chan-actions">
                        <form action={testChannelAction}>
                          <input type="hidden" name="kind" value={kind} />
                          <button type="submit" className="btn btn-sm btn-ghost">{t("channels.test")}</button>
                        </form>
                        <form action={disconnectChannelAction}>
                          <input type="hidden" name="kind" value={kind} />
                          <button type="submit" className="btn btn-sm btn-ghost">{t("channels.disconnect")}</button>
                        </form>
                      </div>
                    )}
                  </>
                )}
              </section>
            );
          })}
        </div>
        <ChannelPreview digest={preview} title={t("channels.preview")} />
      </div>
    </div>
  );
}
