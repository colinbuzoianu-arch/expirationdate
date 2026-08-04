import { cache } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { assertEnv } from "@/lib/env";
import { resolveTenant, TENANT_COOKIE, type Ctx } from "./ctx";

const TENANT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

// cache() memoizes per request: the dashboard layout and every nested page
// call requireCtx() independently (there's no prop-drilling across a Server
// Component tree), so without this each of those would re-hit Supabase and
// the membership query on every single request.

/** Returns the Supabase auth user, or null if unauthenticated. Never redirects. */
export const getSession = cache(async () => {
  assertEnv();
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** Like getSession(), but redirects to /login instead of returning null. */
export const requireUser = cache(async () => {
  const user = await getSession();
  if (!user) redirect("/login");
  return user;
});

/**
 * Resolves the full request Ctx (tenant + role + threshold), rewriting the
 * ged_tenant cookie if it was absent or pointed at a tenant this user isn't
 * a member of. Redirects to /login if unauthenticated, /onboarding if
 * authenticated but has no tenant yet.
 */
export const requireCtx = cache(async (): Promise<Ctx> => {
  const user = await requireUser();

  const cookieStore = cookies();
  const cookieTenantId = cookieStore.get(TENANT_COOKIE)?.value;

  const resolved = await resolveTenant(user.id, cookieTenantId);
  if (!resolved) redirect("/onboarding");

  if (resolved.changed) {
    try {
      cookieStore.set(TENANT_COOKIE, resolved.tenantId, {
        path: "/",
        maxAge: TENANT_COOKIE_MAX_AGE,
        sameSite: "lax",
      });
    } catch {
      // Called during the render of a Server Component, which can't set
      // cookies — the next Server Action or Route Handler will pick this up.
    }
  }

  return resolved.ctx;
});
