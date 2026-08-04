import { NextResponse } from "next/server";
import { seedDemo } from "@/prisma/seed-demo";
import { seedDemoDe } from "@/prisma/seed-demo-de";
import { resetMonthlyOcrUsage } from "@/lib/data/tenants";

/**
 * Nightly reset of both demo tenants (RO and DE), plus — only on the 1st
 * of the calendar month — a reset of every tenant's OCR usage counter.
 * This endpoint deletes data — the secret check happens before anything
 * else touches the database, and an absent CRON_SECRET fails closed.
 * Each piece runs independently: one failing is reported but doesn't
 * block the others.
 *
 * Accepted risk, same one already called out for the demo reset: Vercel's
 * Hobby-plan cron timing isn't guaranteed to the minute, and a run can be
 * skipped entirely some days. If the 1st is skipped, that tenant's counter
 * resets a day late next run rather than never — not worth adding stateful
 * tracking to fix for a soft usage cap.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isFirstOfMonth = new Date().getUTCDate() === 1;

  const [demoResults, ocrResult] = await Promise.all([
    Promise.allSettled([seedDemo(), seedDemoDe()]),
    isFirstOfMonth ? Promise.allSettled([resetMonthlyOcrUsage()]) : Promise.resolve(null),
  ]);

  const [ro, de] = demoResults;
  if (ro.status === "rejected") console.error("RO demo reset failed:", ro.reason);
  if (de.status === "rejected") console.error("DE demo reset failed:", de.reason);

  let ocrReset: string = "skipped (not the 1st of the month)";
  if (ocrResult) {
    const [result] = ocrResult;
    if (result.status === "fulfilled") {
      ocrReset = `ok (${result.value} tenants)`;
    } else {
      console.error("Monthly OCR usage reset failed:", result.reason);
      ocrReset = String(result.reason);
    }
  }

  const ok =
    ro.status === "fulfilled" &&
    de.status === "fulfilled" &&
    (!ocrResult || ocrResult[0].status === "fulfilled");

  return NextResponse.json(
    {
      ok,
      ro: ro.status === "fulfilled" ? "ok" : String(ro.reason),
      de: de.status === "fulfilled" ? "ok" : String(de.reason),
      ocrReset,
    },
    { status: ok ? 200 : 500 }
  );
}
