import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import { mutate } from "./index";

export interface CreateSiteInput {
  name: string;
}

export async function listSites(ctx: Ctx) {
  return db.site.findMany({
    where: { tenantId: ctx.tenantId },
    orderBy: { name: "asc" },
  });
}

export async function getSite(ctx: Ctx, id: string) {
  const site = await db.site.findFirst({
    where: { id, tenantId: ctx.tenantId },
  });
  if (!site) throw new NotFoundError();
  return site;
}

export async function createSite(ctx: Ctx, input: CreateSiteInput) {
  return mutate(
    ctx,
    "site.manage",
    async (tx) => tx.site.create({ data: { tenantId: ctx.tenantId, name: input.name } }),
    (site) => ({ action: "site.created", entity: "Site", entityId: site.id, after: input })
  );
}
