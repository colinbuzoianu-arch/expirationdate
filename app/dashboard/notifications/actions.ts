"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { NOTIF_SEEN_COOKIE } from "@/lib/notifications/cookie";

/**
 * Called once the notifications page has rendered: from now on, everything
 * listed counts as read. Per browser, in a cookie — a person on a phone and
 * a laptop sees "new" once on each, which for a reminder list is a feature.
 */
export async function markNotificationsSeenAction() {
  cookies().set(NOTIF_SEEN_COOKIE, new Date().toISOString(), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
  });
  revalidatePath("/dashboard", "layout");
}
