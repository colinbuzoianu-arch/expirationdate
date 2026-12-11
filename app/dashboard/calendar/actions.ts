"use server";

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { rotateCalendarNonce } from "@/lib/calendar/prefs";
import { createTranslator } from "@/lib/i18n";

/** "Reset my links": a new nonce, so every feed URL minted before stops verifying. */
export async function resetCalendarLinksAction() {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  let query: string;
  try {
    await rotateCalendarNonce(ctx.userId);
    query = `notice=${encodeURIComponent(t("calendar.reset.done"))}`;
  } catch (err) {
    console.error("Rotating the calendar nonce failed:", err);
    query = `error=${encodeURIComponent(t("calendar.unavailable"))}`;
  }
  redirect(`/dashboard/calendar?${query}`);
}
