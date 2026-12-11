// The personal calendar-feed link. Calendar apps (Outlook, Google, Apple)
// poll the feed URL on their own, with no session, so the URL itself is the
// credential: who it is for, which tenant, which scope, plus an HMAC.
//
// Revocable without a table: the payload carries a per-user nonce that also
// lives in the auth user's app_metadata. "Reset link" rotates the nonce, and
// every link minted with the old one stops verifying (see lib/calendar/prefs).
// Signed with CRON_SECRET under its own purpose string, so a digest
// unsubscribe token can never be replayed as a calendar token or vice versa.

import { createHmac, timingSafeEqual } from "node:crypto";

const PURPOSE = "ged-calendar-feed:v1";

export type CalendarScope = "mine" | "all";

export interface CalendarTokenPayload {
  userId: string;
  tenantId: string;
  scope: CalendarScope;
  nonce: string;
}

function sign(body: string, key: string): string {
  return createHmac("sha256", key).update(`${PURPOSE}:${body}`).digest("base64url");
}

export function calendarToken(payload: CalendarTokenPayload, key: string): string {
  const body = Buffer.from(
    JSON.stringify([payload.userId, payload.tenantId, payload.scope, payload.nonce])
  ).toString("base64url");
  return `${body}.${sign(body, key)}`;
}

/** The payload, or null for anything tampered with, malformed, or with no secret configured. */
export function verifyCalendarToken(token: string, key?: string): CalendarTokenPayload | null {
  const k = key ?? process.env.CRON_SECRET;
  if (!k) return null;

  const [body, sig] = token.split(".");
  if (!body || !sig) return null;

  const expected = Buffer.from(sign(body, k));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  try {
    const parsed: unknown = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!Array.isArray(parsed) || parsed.length !== 4) return null;
    const [userId, tenantId, scope, nonce] = parsed;
    if (
      typeof userId !== "string" ||
      typeof tenantId !== "string" ||
      typeof nonce !== "string" ||
      (scope !== "mine" && scope !== "all")
    ) {
      return null;
    }
    return { userId, tenantId, scope, nonce };
  } catch {
    return null;
  }
}
