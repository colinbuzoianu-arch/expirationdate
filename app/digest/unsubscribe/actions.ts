"use server";

import { redirect } from "next/navigation";
import { setDigestSubscribed } from "@/lib/auth/digestPrefs";
import { verifyDigestToken } from "@/lib/digest/token";

/**
 * A POST, never the GET itself: mail scanners pre-open every link in an
 * email, and a GET that unsubscribed would quietly unsubscribe people whose
 * company runs one. The page shows a button; the button posts here.
 */
export async function setDigestAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const lang = String(formData.get("lang") ?? "en");
  const subscribe = formData.get("subscribe") === "1";

  const userId = verifyDigestToken(token);
  const params = new URLSearchParams({ token, lang });

  if (!userId) {
    params.set("state", "invalid");
  } else {
    try {
      await setDigestSubscribed(userId, subscribe);
      params.set("state", subscribe ? "resubscribed" : "unsubscribed");
    } catch (err) {
      console.error("Updating the digest preference failed:", err);
      params.set("state", "error");
    }
  }

  redirect(`/digest/unsubscribe?${params.toString()}`);
}
