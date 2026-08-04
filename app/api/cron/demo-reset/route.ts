import { NextResponse } from "next/server";
import { seedDemo } from "@/prisma/seed-demo";
import { seedDemoDe } from "@/prisma/seed-demo-de";

/**
 * Nightly reset of both demo tenants (RO and DE). This endpoint deletes
 * data — the secret check happens before anything else touches the
 * database, and an absent CRON_SECRET fails closed (never silently allows
 * the request through). Each tenant reseeds independently: a failure in one
 * is reported but doesn't prevent the other from resetting.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = await Promise.allSettled([seedDemo(), seedDemoDe()]);
  const [ro, de] = results;

  if (ro.status === "rejected") console.error("RO demo reset failed:", ro.reason);
  if (de.status === "rejected") console.error("DE demo reset failed:", de.reason);

  const ok = ro.status === "fulfilled" && de.status === "fulfilled";
  return NextResponse.json(
    {
      ok,
      ro: ro.status === "fulfilled" ? "ok" : String(ro.reason),
      de: de.status === "fulfilled" ? "ok" : String(de.reason),
    },
    { status: ok ? 200 : 500 }
  );
}
