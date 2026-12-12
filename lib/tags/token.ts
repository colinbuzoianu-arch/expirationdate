// The link inside a printed QR tag: /t/<obligationId>.<signature>. Anyone
// holding the paper can open it, so the link itself is the credential — an
// HMAC over the obligation id stops anyone from walking ids to read other
// companies' registers. Signed with CRON_SECRET under its own purpose string
// (like the calendar and digest tokens), so no token can stand in for another.
//
// No table and no migration: a tag stops working when its obligation is
// deleted. Tags are only issued for things, never people (see isTaggable).

import { createHmac, timingSafeEqual } from "node:crypto";
import type { SubjectType } from "@prisma/client";

const PURPOSE = "ged-qr-tag:v1";
/** 12 bytes of HMAC = 16 characters: unguessable, and keeps the QR code small. */
const SIG_BYTES = 12;

function sign(id: string, key: string): string {
  return createHmac("sha256", key).update(`${PURPOSE}:${id}`).digest().subarray(0, SIG_BYTES).toString("base64url");
}

export function tagToken(obligationId: string, key: string): string {
  return `${obligationId}.${sign(obligationId, key)}`;
}

/** The obligation id, or null for anything tampered with, malformed, or with no secret configured. */
export function verifyTagToken(token: string, key?: string): string | null {
  const k = key ?? process.env.CRON_SECRET;
  if (!k) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const id = token.slice(0, dot);
  if (!/^[a-z0-9_-]{8,64}$/i.test(id)) return null;
  const expected = Buffer.from(sign(id, k));
  const given = Buffer.from(token.slice(dot + 1));
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return id;
}

/** People never get a public tag: a name on a sticker in a hallway is personal data on display. */
export function isTaggable(subjectType: SubjectType | string): boolean {
  return subjectType !== "PERSON";
}

export function tagPath(token: string): string {
  return `/t/${token}`;
}
