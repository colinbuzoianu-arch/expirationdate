// Sending one message to a channel. Never follows redirects (a webhook that
// redirects is not one we checked), times out after 10 s, and reports the
// provider's status so the settings page can say what went wrong.

import { parseWebhookUrl, type ChannelKind } from "./url";
import { slackPayload, teamsPayload, type ChannelDigest } from "./message";

export type PostResult = { ok: true } | { ok: false; status: number | "network" | "invalid" };

export async function postToChannel(kind: ChannelKind, rawUrl: string, digest: ChannelDigest): Promise<PostResult> {
  const url = parseWebhookUrl(kind, rawUrl);
  if (!url) return { ok: false, status: "invalid" };
  const payload = kind === "teams" ? teamsPayload(digest) : slackPayload(digest);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    // Teams Workflows answer 202 Accepted; Slack 200 "ok".
    return res.status >= 200 && res.status < 300 ? { ok: true } : { ok: false, status: res.status };
  } catch {
    return { ok: false, status: "network" };
  }
}
