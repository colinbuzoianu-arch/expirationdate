import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getTenantBySlug } from "@/lib/data/tenants";
import { TENANT_COOKIE } from "@/lib/auth/ctx";

const TENANT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

/**
 * One hop from the landing page CTA into the demo dashboard, no signup.
 * Any failure here — missing env, Supabase down, wrong credentials —
 * degrades to a redirect back to /login with a message, never a 500 in
 * front of a prospect.
 */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const email = process.env.DEMO_USER_EMAIL;
  const password = process.env.DEMO_USER_PASSWORD;

  if (!email || !password) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("The demo is temporarily unavailable.")}`
    );
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("The demo is temporarily unavailable.")}`
    );
  }

  const demoTenant = await getTenantBySlug("demo");
  const response = NextResponse.redirect(`${origin}/dashboard`);

  if (demoTenant) {
    response.cookies.set(TENANT_COOKIE, demoTenant.id, {
      path: "/",
      maxAge: TENANT_COOKIE_MAX_AGE,
      sameSite: "lax",
    });
  }

  return response;
}
