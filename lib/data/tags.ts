// QR inspection tags. Two reads: the tenant's taggable obligations (for the
// print sheet), and one obligation's public status (for the scanned page,
// which has no session — the signed token is the credential, see
// lib/tags/token.ts). The public read returns only what the tag page shows.

import { db } from "@/lib/db";
import type { Ctx } from "@/lib/auth/ctx";
import { isTaggable } from "@/lib/tags/token";

export async function listTaggableObligations(ctx: Ctx) {
  const rows = await db.obligation.findMany({
    where: { tenantId: ctx.tenantId, NOT: { subjectType: "PERSON" } },
    orderBy: [{ subjectLabel: "asc" }, { title: "asc" }],
    select: { id: true, title: true, subjectLabel: true, subjectType: true },
  });
  return rows.filter((r) => isTaggable(r.subjectType)).map(({ id, title, subjectLabel }) => ({ id, title, subjectLabel }));
}

/** Ctx-less by design: called only with an id from a verified tag token. Never for people. */
export async function getPublicTagStatus(obligationId: string) {
  const o = await db.obligation.findFirst({
    where: { id: obligationId },
    select: {
      title: true,
      subjectLabel: true,
      subjectType: true,
      validUntil: true,
      area: true,
      site: { select: { name: true } },
      tenant: { select: { name: true, expiringSoonDays: true, country: true } },
    },
  });
  if (!o || !isTaggable(o.subjectType)) return null;
  return {
    title: o.title,
    subjectLabel: o.subjectLabel,
    validUntil: o.validUntil,
    place: o.site?.name ?? o.area,
    tenantName: o.tenant.name,
    expiringSoonDays: o.tenant.expiringSoonDays,
    country: o.tenant.country,
  };
}
