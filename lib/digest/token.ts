// The unsubscribe link in the weekly digest has to work without signing in
// (people open it on a phone, from the mail app), so it carries the user id
// plus an HMAC of it. Signed with CRON_SECRET — already a long random
// server-only value, and the digest is sent by the cron that owns it.
// Without the secret nobody can mint a link that unsubscribes someone else.

import { createHmac, timingSafeEqual } from "node:crypto";

const PURPOSE = "ged-weekly-digest:v1";

function secret(): string {
  const s = process.env.CRON_SECRET;
  if (!s) throw new Error("CRON_SECRET is not set — cannot sign digest links.");
  return s;
}

function sign(userId: string, key: string): string {
  return createHmac("sha256", key).update(`${PURPOSE}:${userId}`).digest("base64url");
}

export function digestToken(userId: string, key: string = secret()): string {
  return `${Buffer.from(userId).toString("base64url")}.${sign(userId, key)}`;
}

/**
 * The user id the token was issued for, or null if it was tampered with —
 * or if no secret is configured, so a misconfigured deploy shows "invalid
 * link" instead of crashing the page.
 */
export function verifyDigestToken(token: string, key?: string): string | null {
  const k = key ?? process.env.CRON_SECRET;
  if (!k) return null;
  const [idPart, sig] = token.split(".");
  if (!idPart || !sig) return null;

  let userId: string;
  try {
    userId = Buffer.from(idPart, "base64url").toString("utf8");
  } catch {
    return null;
  }
  if (!userId) return null;

  const expected = Buffer.from(sign(userId, k));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return userId;
}
