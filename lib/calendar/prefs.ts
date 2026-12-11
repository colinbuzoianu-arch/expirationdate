// The per-user nonce that makes calendar links revocable. In the auth user's
// app_metadata (admin-writable only), like the digest opt-out: one string per
// person, no migration. Rotating it invalidates every feed URL that person
// has ever been given, in every tenant.

import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const KEY = "ged_calendar_nonce";

function newNonce(): string {
  return randomBytes(9).toString("base64url");
}

async function readMetadata(userId: string) {
  const { data, error } = await createAdminClient().auth.admin.getUserById(userId);
  if (error || !data.user) throw error ?? new Error("User not found.");
  return data.user.app_metadata ?? {};
}

async function writeNonce(userId: string, metadata: Record<string, unknown>, nonce: string) {
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
    app_metadata: { ...metadata, [KEY]: nonce },
  });
  if (error) throw error;
}

/** The current nonce, or null if this person never opened the calendar page. */
export async function readCalendarNonce(userId: string): Promise<string | null> {
  const value = (await readMetadata(userId))[KEY];
  return typeof value === "string" && value.length > 0 ? value : null;
}

export async function getOrCreateCalendarNonce(userId: string): Promise<string> {
  const metadata = await readMetadata(userId);
  const existing = metadata[KEY];
  if (typeof existing === "string" && existing.length > 0) return existing;
  const nonce = newNonce();
  await writeNonce(userId, metadata, nonce);
  return nonce;
}

export async function rotateCalendarNonce(userId: string): Promise<string> {
  const metadata = await readMetadata(userId);
  const nonce = newNonce();
  await writeNonce(userId, metadata, nonce);
  return nonce;
}
