import type { Role } from "@prisma/client";
import { listMembershipsForUser } from "@/lib/data/tenants";
import { resolveLocale, type Locale } from "@/lib/i18n";

export type Ctx = {
  userId: string;
  tenantId: string;
  role: Role;
  isDemo: boolean;
  expiringSoonDays: number;
  locale: Locale;
  // Display-only, for the app shell: the sidebar names the tenant and the
  // person signed in, and the dashboard tells them when the next reminder
  // email goes out. Carried on Ctx because resolveTenant already has the
  // membership and the tenant row in hand — a second query per request to
  // re-read the company name would be pure waste.
  tenantName: string;
  alertsEnabled: boolean;
  userName: string | null;
  userEmail: string;
};

export const TENANT_COOKIE = "ged_tenant";

/**
 * The tenant cookie is a HINT, never a grant. Every call re-confirms the
 * cookie value is one of the user's actual memberships; if it's absent or
 * points at a tenant the user doesn't belong to, fall back to their first
 * membership. A user who edits the cookie by hand gets their OWN first
 * tenant back, never someone else's — the lookup is keyed off userId, so
 * there is no id space the cookie could point into that isn't already
 * theirs.
 *
 * Returns null if the user has no memberships yet (send them to /onboarding).
 */
export async function resolveTenant(
  userId: string,
  cookieTenantId: string | undefined
): Promise<{ ctx: Ctx; tenantId: string; changed: boolean } | null> {
  const memberships = await listMembershipsForUser(userId);
  if (memberships.length === 0) return null;

  const match =
    memberships.find((m) => m.tenantId === cookieTenantId) ?? memberships[0];

  const ctx: Ctx = {
    userId,
    tenantId: match.tenantId,
    role: match.role,
    isDemo: match.isDemo,
    expiringSoonDays: match.expiringSoonDays,
    locale: resolveLocale(match.market),
    tenantName: match.tenantName,
    alertsEnabled: match.alertsEnabled,
    userName: match.userName,
    userEmail: match.userEmail,
  };

  return { ctx, tenantId: match.tenantId, changed: match.tenantId !== cookieTenantId };
}
