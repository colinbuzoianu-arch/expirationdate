import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import { mutate } from "./index";

export interface MembershipSummary {
  tenantId: string;
  tenantName: string;
  role: Role;
  isDemo: boolean;
  expiringSoonDays: number;
  market: string;
  alertsEnabled: boolean;
  /** The signed-in user, for the shell footer — null when they never set a name. */
  userName: string | null;
  userEmail: string;
}

/**
 * The one export in lib/data that does NOT take a Ctx first: it's what
 * resolves a user's memberships INTO a Ctx (lib/auth/ctx.ts calls this), so
 * no Ctx can exist yet at the point it runs. It's scoped by userId instead
 * of tenantId, deliberately — "which tenants can I act as" necessarily spans
 * tenants. Every other function below takes Ctx first and filters by
 * ctx.tenantId like the rest of lib/data.
 */
export async function listMembershipsForUser(
  userId: string
): Promise<MembershipSummary[]> {
  const memberships = await db.membership.findMany({
    where: { userId },
    include: { tenant: true, user: true },
    orderBy: { id: "asc" },
  });

  return memberships.map((m) => ({
    tenantId: m.tenantId,
    tenantName: m.tenant.name,
    role: m.role,
    isDemo: m.tenant.isDemo,
    expiringSoonDays: m.tenant.expiringSoonDays,
    market: m.tenant.market,
    alertsEnabled: m.tenant.alertsEnabled,
    userName: m.user.name,
    userEmail: m.user.email,
  }));
}

/**
 * The other Ctx-less exception, for the same reason: onboarding creates the
 * first Tenant + Membership for a user who by definition has no Ctx yet. It
 * runs its own transaction and audit write rather than going through
 * mutate() — mutate() checks a permission against an existing membership,
 * and there isn't one until this function returns.
 */
export async function createTenantAndMembership(
  userId: string,
  input: { name: string; slug: string; country: string; siteName: string }
): Promise<{ tenantId: string }> {
  const result = await db.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: input.name,
        slug: input.slug,
        country: input.country,
        market: input.country, // equal today; diverges only once AT/CH exist
      },
    });

    await tx.membership.create({
      data: { tenantId: tenant.id, userId, role: "ADMIN" },
    });

    await tx.site.create({
      data: { tenantId: tenant.id, name: input.siteName },
    });

    await tx.auditLog.create({
      data: {
        tenantId: tenant.id,
        actorId: userId,
        action: "tenant.created",
        entity: "Tenant",
        entityId: tenant.id,
        after: { name: tenant.name, slug: tenant.slug, country: tenant.country },
      },
    });

    return tenant;
  });

  return { tenantId: result.id };
}

/**
 * Upserts the app User row for a Supabase auth user. Called from exactly one
 * place — app/auth/callback/route.ts — never scattered across the app. The
 * id is the Supabase auth uid; app User and auth.users share a primary key.
 */
export async function upsertUserFromAuth(
  id: string,
  email: string,
  name?: string | null
): Promise<void> {
  await db.user.upsert({
    where: { id },
    create: { id, email, name: name ?? null },
    update: { email },
  });
}

export async function getTenant(ctx: Ctx) {
  const tenant = await db.tenant.findFirst({ where: { id: ctx.tenantId } });
  if (!tenant) throw new NotFoundError();
  return tenant;
}

/**
 * A third Ctx-less exception: app/demo/route.ts needs the demo tenant's id
 * to set the tenant cookie right after signing the visitor in — before any
 * Ctx can exist for them.
 */
export async function getTenantBySlug(slug: string) {
  return db.tenant.findFirst({ where: { slug } });
}

/**
 * A fourth Ctx-less exception: resets every tenant's monthly OCR usage
 * counter to zero. Called only by app/api/cron/demo-reset/route.ts, and
 * only when the calendar has actually rolled to a new month — this
 * function itself doesn't guard that, the caller does, since "reset
 * everyone's counter" touching all tenants isn't something any single
 * caller's Ctx could scope to begin with.
 */
export async function resetMonthlyOcrUsage(): Promise<number> {
  const result = await db.tenant.updateMany({ data: { ocrExtractionsThisMonth: 0 } });
  return result.count;
}

/**
 * A fifth Ctx-less exception, same shape as resetMonthlyOcrUsage: resets
 * every tenant's monthly document-generation usage counter. Called only by
 * the demo-reset cron, only on the 1st of the month.
 */
export async function resetMonthlyDocGenerationUsage(): Promise<number> {
  const result = await db.tenant.updateMany({ data: { docGenerationsThisMonth: 0 } });
  return result.count;
}

export interface UpdateTenantSettingsInput {
  alertsEnabled: boolean;
  alertRecipient: string | null;
}

/** The settings-page write: alert toggle + fallback recipient. ADMIN-gated via the "tenant.settings" permission. */
export async function updateTenantSettings(ctx: Ctx, input: UpdateTenantSettingsInput) {
  let before: { alertsEnabled: boolean; alertRecipient: string | null } | null = null;

  return mutate(
    ctx,
    "tenant.settings",
    async (tx) => {
      const existing = await tx.tenant.findFirst({ where: { id: ctx.tenantId } });
      if (!existing) throw new NotFoundError();
      before = { alertsEnabled: existing.alertsEnabled, alertRecipient: existing.alertRecipient };

      return tx.tenant.update({ where: { id: ctx.tenantId }, data: input });
    },
    (updated) => ({
      action: "tenant.settings_updated",
      entity: "Tenant",
      entityId: ctx.tenantId,
      before,
      after: { alertsEnabled: updated.alertsEnabled, alertRecipient: updated.alertRecipient },
    })
  );
}

/** Tenant members, for populating an "Owner" picker on the obligation form. */
export async function listMembers(ctx: Ctx) {
  const memberships = await db.membership.findMany({
    where: { tenantId: ctx.tenantId },
    include: { user: true },
    orderBy: { id: "asc" },
  });
  return memberships.map((m) => ({ id: m.user.id, name: m.user.name, email: m.user.email }));
}
