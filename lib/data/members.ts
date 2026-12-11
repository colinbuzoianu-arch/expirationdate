// The team: who belongs to a tenant and with which role. Everything here is
// ADMIN-only ("member.manage") and goes through mutate(), so the demo stays
// read-only and every change lands in the audit trail.
//
// Creating the Supabase auth account for an invitee is NOT done here — that
// needs the service-role key, which lives behind lib/auth/invite.ts. This
// module only ever receives the resulting auth uid, the same way
// upsertUserFromAuth does: app User and auth.users share a primary key.

import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { can } from "@/lib/auth/rbac";
import { NotFoundError, ValidationError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import { createTranslator } from "@/lib/i18n";
import { mutate } from "./index";

export interface TeamMember {
  userId: string;
  email: string;
  name: string | null;
  role: Role;
  /** How many of this tenant's obligations name them as owner. */
  ownedCount: number;
  isSelf: boolean;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** The team page. ADMIN-only: the list carries every member's email. */
export async function listTeam(ctx: Ctx): Promise<TeamMember[]> {
  can(ctx, "member.manage");

  const [memberships, owned] = await Promise.all([
    db.membership.findMany({
      where: { tenantId: ctx.tenantId },
      include: { user: true },
      orderBy: { id: "asc" },
    }),
    db.obligation.groupBy({
      by: ["ownerId"],
      where: { tenantId: ctx.tenantId, ownerId: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const ownedBy = new Map(owned.map((o) => [o.ownerId, o._count._all]));

  return memberships.map((m) => ({
    userId: m.userId,
    email: m.user.email,
    name: m.user.name,
    role: m.role,
    ownedCount: ownedBy.get(m.userId) ?? 0,
    isSelf: m.userId === ctx.userId,
  }));
}

/**
 * Ctx-less exception, alongside listMembershipsForUser in tenants.ts: "does
 * anyone with this email already have a GED account" necessarily looks across
 * tenants. It returns only an id, never which tenants that user belongs to,
 * and the team page never tells the inviting admin whether the account
 * existed — the invitation reads the same either way.
 */
export async function findUserIdByEmail(email: string): Promise<string | null> {
  const user = await db.user.findUnique({ where: { email: normalizeEmail(email) } });
  return user?.id ?? null;
}

/**
 * Adds an existing auth user to this tenant. `userId` is the Supabase auth uid
 * (from lib/auth/invite.ts); the app User row is created here if this is
 * their first tenant, so they can be picked as an obligation owner right
 * away — before they have ever signed in.
 */
export async function addMember(
  ctx: Ctx,
  input: { userId: string; email: string; role: Role }
): Promise<void> {
  const t = createTranslator(ctx.locale);
  const email = normalizeEmail(input.email);

  await mutate(
    ctx,
    "member.manage",
    async (tx) => {
      const existing = await tx.membership.findUnique({
        where: { tenantId_userId: { tenantId: ctx.tenantId, userId: input.userId } },
      });
      if (existing) throw new ValidationError(t("team.error.alreadyMember", { email }));

      await tx.user.upsert({
        where: { id: input.userId },
        create: { id: input.userId, email },
        update: {},
      });

      return tx.membership.create({
        data: { tenantId: ctx.tenantId, userId: input.userId, role: input.role },
      });
    },
    () => ({
      action: "member.invited",
      entity: "Membership",
      entityId: input.userId,
      after: { email, role: input.role },
    })
  );
}

/** Nobody edits their own access: it is what guarantees a tenant always keeps an admin. */
function refuseSelf(ctx: Ctx, userId: string) {
  if (userId === ctx.userId) {
    throw new ValidationError(createTranslator(ctx.locale)("team.error.self"));
  }
}

export async function updateMemberRole(ctx: Ctx, userId: string, role: Role): Promise<void> {
  refuseSelf(ctx, userId);
  let before: Role | null = null;

  await mutate(
    ctx,
    "member.manage",
    async (tx) => {
      const existing = await tx.membership.findUnique({
        where: { tenantId_userId: { tenantId: ctx.tenantId, userId } },
      });
      if (!existing) throw new NotFoundError();
      before = existing.role;

      return tx.membership.update({ where: { id: existing.id }, data: { role } });
    },
    () => ({
      action: "member.role_changed",
      entity: "Membership",
      entityId: userId,
      before: { role: before },
      after: { role },
    })
  );
}

/**
 * Removes the membership (never the User — they may belong to other tenants)
 * and, in the same transaction, unassigns every obligation of THIS tenant
 * they owned. Without that, the nightly alert run would keep emailing
 * someone who no longer works there.
 */
export async function removeMember(
  ctx: Ctx,
  userId: string
): Promise<{ email: string; unassigned: number }> {
  refuseSelf(ctx, userId);
  let snapshot: { email: string; role: Role } | null = null;

  return mutate(
    ctx,
    "member.manage",
    async (tx) => {
      const existing = await tx.membership.findUnique({
        where: { tenantId_userId: { tenantId: ctx.tenantId, userId } },
        include: { user: true },
      });
      if (!existing) throw new NotFoundError();
      snapshot = { email: existing.user.email, role: existing.role };

      const { count } = await tx.obligation.updateMany({
        where: { tenantId: ctx.tenantId, ownerId: userId },
        data: { ownerId: null },
      });
      await tx.membership.delete({ where: { id: existing.id } });

      return { email: existing.user.email, unassigned: count };
    },
    (result) => ({
      action: "member.removed",
      entity: "Membership",
      entityId: userId,
      before: snapshot,
      after: { unassignedObligations: result.unassigned },
    })
  );
}

/** The one member row the resend action needs — email + role, tenant-scoped. */
export async function getTeamMember(ctx: Ctx, userId: string) {
  can(ctx, "member.manage");
  const m = await db.membership.findUnique({
    where: { tenantId_userId: { tenantId: ctx.tenantId, userId } },
    include: { user: true },
  });
  if (!m) throw new NotFoundError();
  return { userId: m.userId, email: m.user.email, role: m.role };
}
