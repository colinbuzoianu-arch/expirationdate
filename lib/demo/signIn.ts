import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getTenantBySlug } from "@/lib/data/tenants";
import { TENANT_COOKIE } from "@/lib/auth/ctx";

const TENANT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

/**
 * Shared by app/demo/route.ts (RO) and app/demo-de/route.ts (DE). Any
 * failure — missing env, Supabase down, wrong credentials — degrades to a
 * redirect back to /login with a message, never a 500 in front of a
 * prospect.
 */
export async function handleDemoSignIn(
  origin: string,
  emailEnvVar: string,
  passwordEnvVar: string,
  tenantSlug: string
): Promise<NextResponse> {
  const email = process.env[emailEnvVar];
  const password = process.env[passwordEnvVar];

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

  const demoTenant = await getTenantBySlug(tenantSlug);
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
