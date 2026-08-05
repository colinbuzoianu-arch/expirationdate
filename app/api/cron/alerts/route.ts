import { NextResponse } from "next/server";
import { sendDueAlerts } from "@/lib/alerts/engine";

/**
 * Nightly reminder/escalation run — 60/30/7-day reminders plus overdue and
 * weekly overdue-repeat alerts. The secret check happens before anything
 * else runs; an absent CRON_SECRET fails closed. All the dedup, recipient
 * resolution, and per-send error handling lives in lib/alerts/engine.ts —
 * this route is just the auth gate and the entry point.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await sendDueAlerts(new Date());
  return NextResponse.json(summary);
}
