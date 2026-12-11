// Read side of the Monday digest. Ctx-less for the same reason as
// findAlertCandidates in alerts.ts: the run spans every tenant by definition.
// Demo tenants and tenants with alerts switched off are excluded by the query
// itself — the master alert switch in settings silences the digest too.

import type { ObligationType, Role } from "@prisma/client";
import { db } from "@/lib/db";
import { statusDateRange } from "@/lib/domain/status";
import { resolveLocale, type Locale } from "@/lib/i18n";

export interface DigestItem {
  id: string;
  title: string;
  type: ObligationType;
  subjectLabel: string;
  siteName: string | null;
  validUntil: Date;
  ownerId: string | null;
}

export interface DigestMember {
  userId: string;
  email: string;
  name: string | null;
  role: Role;
}

export interface DigestTenant {
  id: string;
  name: string;
  locale: Locale;
  expiringSoonDays: number;
  members: DigestMember[];
  /** Overdue + expiring within the tenant's own amber window, soonest first. */
  items: DigestItem[];
}

export async function loadDigestTenants(now: Date): Promise<DigestTenant[]> {
  const tenants = await db.tenant.findMany({
    where: { isDemo: false, alertsEnabled: true },
    include: { members: { include: { user: true }, orderBy: { id: "asc" } } },
  });

  const result: DigestTenant[] = [];
  for (const tenant of tenants) {
    const items = await db.obligation.findMany({
      where: {
        tenantId: tenant.id,
        validUntil: { lt: statusDateRange("soon", now, tenant.expiringSoonDays).lt },
      },
      include: { site: true },
      orderBy: { validUntil: "asc" },
    });

    result.push({
      id: tenant.id,
      name: tenant.name,
      locale: resolveLocale(tenant.market),
      expiringSoonDays: tenant.expiringSoonDays,
      members: tenant.members.map((m) => ({
        userId: m.userId,
        email: m.user.email,
        name: m.user.name,
        role: m.role,
      })),
      items: items.map((o) => ({
        id: o.id,
        title: o.title,
        type: o.type,
        subjectLabel: o.subjectLabel,
        siteName: o.site?.name ?? null,
        validUntil: o.validUntil,
        ownerId: o.ownerId,
      })),
    });
  }
  return result;
}

/**
 * Dedup lives in the audit trail: one "digest.sent" row per person, tenant
 * and ISO week. A retried or manually re-run cron on the same Monday finds
 * it and sends nothing twice — and the trail shows who was told what, when.
 */
function digestEntityId(userId: string, weekKey: string): string {
  return `${userId}:${weekKey}`;
}

export async function wasDigestSent(tenantId: string, userId: string, weekKey: string): Promise<boolean> {
  const row = await db.auditLog.findFirst({
    where: {
      tenantId,
      action: "digest.sent",
      entity: "WeeklyDigest",
      entityId: digestEntityId(userId, weekKey),
    },
    select: { id: true },
  });
  return row !== null;
}

export async function recordDigestSent(
  tenantId: string,
  userId: string,
  weekKey: string,
  details: { sentTo: string; overdue: number; soon: number; unassigned: number }
): Promise<void> {
  await db.auditLog.create({
    data: {
      tenantId,
      actorId: null,
      action: "digest.sent",
      entity: "WeeklyDigest",
      entityId: digestEntityId(userId, weekKey),
      after: details,
    },
  });
}
