import { NextResponse } from "next/server";
import { sendDueAlerts } from "@/lib/alerts/engine";
import { sendWeeklyDigests } from "@/lib/alerts/digest";
import { loadDigestTenants, recordDigestSent, wasDigestSent } from "@/lib/data/digest";
import { isDigestOptedOut } from "@/lib/auth/digestPrefs";
import { digestToken } from "@/lib/digest/token";
import { digestEmail, digestUnsubscribeUrl } from "@/lib/email/digest";
import { sendEmail } from "@/lib/email/send";

/**
 * Nightly reminder/escalation run — 60/30/7-day reminders plus overdue and
 * weekly overdue-repeat alerts — and, on Mondays, the weekly digest. The
 * digest rides on this cron rather than getting its own entry in
 * vercel.json, which keeps the project inside the cron allowance.
 *
 * The secret check happens before anything else runs; an absent CRON_SECRET
 * fails closed. ?digest=force sends this week's digest on any day (still
 * behind the secret, still deduplicated per person per week) — for testing
 * and for re-running a Monday that failed.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const alerts = await sendDueAlerts(now);

  const force = new URL(request.url).searchParams.get("digest") === "force";
  const digest = await sendWeeklyDigests(
    now,
    {
      loadTenants: loadDigestTenants,
      wasSent: wasDigestSent,
      isOptedOut: isDigestOptedOut,
      send: async (d) => {
        const unsubscribe = digestUnsubscribeUrl(digestToken(d.userId, secret), d.locale);
        const { subject, html } = digestEmail(d, now, unsubscribe);
        await sendEmail(d.email, subject, html);
      },
      record: (d, week) =>
        recordDigestSent(d.tenantId, d.userId, week, {
          sentTo: d.email,
          overdue: d.overdue.length,
          soon: d.soon.length,
          unassigned: d.unassigned.length,
        }),
    },
    { force }
  );

  return NextResponse.json({ ...alerts, digest });
}
