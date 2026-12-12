// A webhook URL is a credential: whoever has it can post into the company's
// channel. It is stored encrypted (AES-256-GCM, key derived from CRON_SECRET
// under its own purpose string), so the audit trail and backups never hold
// it in clear. Rotating CRON_SECRET disconnects every channel; the settings
// page then asks for the address again.

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const PURPOSE = "ged-channel-webhook:v1";

function key(secret: string): Buffer {
  return createHash("sha256").update(`${PURPOSE}:${secret}`).digest();
}

export function sealSecret(plain: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(secret), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((b) => b.toString("base64url")).join(".");
}

/** The plain text, or null when it was sealed with another secret or tampered with. */
export function openSecret(sealed: string, secret: string): string | null {
  try {
    const [iv, tag, body] = sealed.split(".").map((p) => Buffer.from(p, "base64url"));
    if (!iv || !tag || !body) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(secret), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
