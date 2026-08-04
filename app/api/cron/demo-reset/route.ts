import { NextResponse } from "next/server";
import { seedDemo } from "@/prisma/seed-demo";

/**
 * Nightly demo reset. This endpoint deletes data — the secret check happens
 * before anything else touches the database, and an absent CRON_SECRET
 * fails closed (never silently allows the request through).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await seedDemo();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Demo reset failed:", err);
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
