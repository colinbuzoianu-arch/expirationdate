import type { ObligationType, SubjectType } from "@prisma/client";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import { deriveStatus, statusDateRange, type Status } from "@/lib/domain/status";
import { typesForCategory, type Category } from "@/lib/domain/categories";
import { nextCycle } from "@/lib/domain/recurrence";
import { mutate } from "./index";

const PAGE_SIZE = 50;

export interface ObligationFilter {
  category?: Category;
  area?: string;
  status?: Status;
  q?: string;
}

export interface ObligationPageFilter extends ObligationFilter {
  page?: number;
}

export interface CreateObligationInput {
  siteId?: string | null;
  area?: string | null;
  type: ObligationType;
  subjectType: SubjectType;
  subjectLabel: string;
  title: string;
  issuedOn?: Date | null;
  validFrom?: Date | null;
  validUntil: Date;
  recurrence?: string | null;
  ownerId?: string | null;
  /** Traces back to lib/catalogue/*.ts when this row came from the register builder. */
  catalogueId?: string | null;
}

export type UpdateObligationInput = Partial<CreateObligationInput>;

function buildWhere(ctx: Ctx, filter: ObligationFilter, now: Date) {
  return {
    tenantId: ctx.tenantId,
    ...(filter.category ? { type: { in: [...typesForCategory(filter.category)] } } : {}),
    ...(filter.area ? { area: filter.area } : {}),
    ...(filter.status
      ? { validUntil: statusDateRange(filter.status, now, ctx.expiringSoonDays) }
      : {}),
    ...(filter.q
      ? {
          OR: [
            { title: { contains: filter.q, mode: "insensitive" as const } },
            { subjectLabel: { contains: filter.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
}

/** Attaches the derived status; never reads a stored one — there isn't one. */
function withStatus<T extends { validUntil: Date }>(ctx: Ctx, row: T, now: Date) {
  return { ...row, status: deriveStatus(row.validUntil, now, ctx.expiringSoonDays) };
}

/** Unpaginated — used by the isolation tests and anywhere a full list is genuinely needed. */
export async function listObligations(ctx: Ctx, filter: ObligationFilter = {}) {
  const now = new Date();
  const rows = await db.obligation.findMany({
    where: buildWhere(ctx, filter, now),
    orderBy: { validUntil: "asc" },
    include: { site: true, owner: true },
  });
  return rows.map((row) => withStatus(ctx, row, now));
}

/**
 * The dashboard list view. 50 rows a page, sorted by validUntil ascending —
 * the thing expiring soonest is the thing you came to see, and overdue items
 * float to the top for free.
 */
export async function listObligationsPage(ctx: Ctx, filter: ObligationPageFilter = {}) {
  const now = new Date();
  const where = buildWhere(ctx, filter, now);
  const page = Math.max(1, filter.page ?? 1);

  const [rows, total] = await Promise.all([
    db.obligation.findMany({
      where,
      orderBy: { validUntil: "asc" },
      include: { site: true, owner: true },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.obligation.count({ where }),
  ]);

  return {
    rows: rows.map((row) => withStatus(ctx, row, now)),
    total,
    page,
    pageSize: PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

/**
 * Counts for the three .stat cards. Three indexed count() calls, not one
 * query that loads every row and filters in JS — the (tenantId, validUntil)
 * index is what makes this cheap regardless of register size. Deliberately
 * ignores the active filter — these are the tenant's overall health, not the
 * filtered view below them.
 */
export async function countByStatus(ctx: Ctx) {
  const now = new Date();
  const [overdue, soon, valid] = await Promise.all([
    db.obligation.count({
      where: { tenantId: ctx.tenantId, validUntil: statusDateRange("overdue", now, ctx.expiringSoonDays) },
    }),
    db.obligation.count({
      where: { tenantId: ctx.tenantId, validUntil: statusDateRange("soon", now, ctx.expiringSoonDays) },
    }),
    db.obligation.count({
      where: { tenantId: ctx.tenantId, validUntil: statusDateRange("valid", now, ctx.expiringSoonDays) },
    }),
  ]);
  return { valid, soon, overdue };
}

/** Populates the second tab row — areas actually in use, not a fixed list. */
export async function listDistinctAreas(ctx: Ctx): Promise<string[]> {
  const rows = await db.obligation.findMany({
    where: { tenantId: ctx.tenantId, area: { not: null } },
    select: { area: true },
    distinct: ["area"],
    orderBy: { area: "asc" },
  });
  return rows.map((r) => r.area).filter((a): a is string => a !== null);
}

/** For the register-builder re-run diff — which catalogue entries already have a row. */
export async function listCatalogueObligations(
  ctx: Ctx
): Promise<{ catalogueId: string; subjectLabel: string }[]> {
  const rows = await db.obligation.findMany({
    where: { tenantId: ctx.tenantId, catalogueId: { not: null } },
    select: { catalogueId: true, subjectLabel: true },
  });
  return rows.filter((r): r is { catalogueId: string; subjectLabel: string } => r.catalogueId !== null);
}

export async function getObligation(ctx: Ctx, id: string) {
  const now = new Date();
  const row = await db.obligation.findFirst({
    where: { id, tenantId: ctx.tenantId },
    include: { site: true, owner: true, evidence: true },
  });
  // Not found and "found, but belongs to another tenant" must look identical —
  // this never confirms the id exists outside the caller's tenant.
  if (!row) throw new NotFoundError();
  return withStatus(ctx, row, now);
}

export async function createObligation(ctx: Ctx, input: CreateObligationInput) {
  return mutate(
    ctx,
    "obligation.create",
    async (tx) =>
      tx.obligation.create({
        data: { ...input, tenantId: ctx.tenantId },
      }),
    (obligation) => ({
      action: "obligation.created",
      entity: "Obligation",
      entityId: obligation.id,
      after: obligation,
    })
  );
}

export async function updateObligation(
  ctx: Ctx,
  id: string,
  input: UpdateObligationInput
) {
  let before: unknown = null;

  return mutate(
    ctx,
    "obligation.update",
    async (tx) => {
      const existing = await tx.obligation.findFirst({
        where: { id, tenantId: ctx.tenantId },
      });
      if (!existing) throw new NotFoundError();
      before = existing;

      return tx.obligation.update({
        where: { id },
        data: input,
      });
    },
    (updated) => ({
      action: "obligation.updated",
      entity: "Obligation",
      entityId: id,
      before,
      after: updated,
    })
  );
}

/**
 * The first-class renew action. With a recurrence, advances validUntil to
 * the next cycle automatically; without one, the caller (the date-picker
 * path in the UI) must supply the new date explicitly.
 */
export async function renewObligation(ctx: Ctx, id: string, explicitValidUntil?: Date) {
  let before: { validUntil: Date } | null = null;

  return mutate(
    ctx,
    "obligation.update",
    async (tx) => {
      const existing = await tx.obligation.findFirst({
        where: { id, tenantId: ctx.tenantId },
      });
      if (!existing) throw new NotFoundError();
      before = { validUntil: existing.validUntil };

      const nextValidUntil = existing.recurrence
        ? nextCycle(existing.validUntil, existing.recurrence)
        : explicitValidUntil;

      if (!nextValidUntil) {
        throw new Error(
          "This obligation has no recurrence — an explicit renewal date is required."
        );
      }

      return tx.obligation.update({
        where: { id },
        data: { validUntil: nextValidUntil },
      });
    },
    (updated) => ({
      action: "obligation.renewed",
      entity: "Obligation",
      entityId: id,
      before,
      after: { validUntil: updated.validUntil },
    })
  );
}

export async function removeObligation(ctx: Ctx, id: string) {
  return mutate(
    ctx,
    "obligation.delete",
    async (tx) => {
      const existing = await tx.obligation.findFirst({
        where: { id, tenantId: ctx.tenantId },
      });
      if (!existing) throw new NotFoundError();

      return tx.obligation.delete({ where: { id } });
    },
    (deleted) => ({
      action: "obligation.deleted",
      entity: "Obligation",
      entityId: id,
      before: deleted,
    })
  );
}
