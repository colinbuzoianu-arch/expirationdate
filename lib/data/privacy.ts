// GDPR for the people GED knows about. A person shows up in two ways:
//   - as an account (a team member): their User row, membership, the
//     obligations they own, the audit rows they authored, alerts sent to them;
//   - as a name written into the register: "Autorizare stivuitorist — Gabriel
//     Toma", a generated document about them, an audit row recording it.
// Both are found from a name and/or an email, tenant-scoped, ADMIN-only.
//
// Export (Art. 15 access, Art. 20 portability) returns all of it as one JSON
// document. Erasure (Art. 17) anonymises rather than deletes the register:
// SSM records have legal retention periods (Art. 17(3)(b)), so obligations and
// their dates stay and the person's name and email are replaced everywhere.
// Their account goes with them if no other tenant still has them.
//
// The audit trail records that an export or erasure happened and what it
// touched — counted, never naming the person (a short one-way reference).

import { createHash } from "node:crypto";
import type { Prisma, Role } from "@prisma/client";
import { db } from "@/lib/db";
import { can } from "@/lib/auth/rbac";
import { ValidationError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import { createTranslator } from "@/lib/i18n";
import { mutate } from "./index";

export const MIN_NAME_LENGTH = 3;

/** Compared against user ids (uuids) when there is no account: matches nothing. Not "\0" — Postgres rejects NUL in text. */
const NO_USER = "-";

export interface PersonQuery {
  name?: string;
  email?: string;
}

export interface PersonMatch {
  query: { name: string | null; email: string | null };
  account: { userId: string; email: string; name: string | null; role: Role | null; otherTenants: number } | null;
  obligations: {
    id: string;
    title: string;
    subjectLabel: string;
    type: string;
    validUntil: Date;
    owned: boolean;
    named: boolean;
    evidence: { id: string; fileName: string; storagePath: string; sha256: string | null; uploadedAt: Date }[];
  }[];
  documents: { id: string; title: string; documentType: string; createdAt: Date; obligationId: string }[];
  auditEntries: { id: string; action: string; entity: string; entityId: string; createdAt: Date; before: unknown; after: unknown; byPerson: boolean }[];
  alerts: { id: string; type: string; sentTo: string; sentAt: Date; obligationId: string }[];
  isFallbackRecipient: boolean;
}

export function normalizeQuery(q: PersonQuery, t: (k: string, v?: Record<string, string | number>) => string) {
  const name = q.name?.trim().replace(/\s+/g, " ") || null;
  const email = q.email?.trim().toLowerCase() || null;
  if (!name && !email) throw new ValidationError(t("privacy.error.empty"));
  if (name && name.length < MIN_NAME_LENGTH) {
    throw new ValidationError(t("privacy.error.nameTooShort", { min: MIN_NAME_LENGTH }));
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ValidationError(t("team.error.email"));
  return { name, email };
}

/** A short, one-way reference for the audit trail — proves which request it was without naming anyone. */
export function subjectRef(query: { name: string | null; email: string | null }): string {
  return createHash("sha256")
    .update(`${(query.name ?? "").toLowerCase()}|${query.email ?? ""}`)
    .digest("hex")
    .slice(0, 12);
}

/** For ILIKE: the user's text, literally. */
function likePattern(s: string): string {
  return `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** For Postgres regexp_replace and JS RegExp alike: the user's text, literally. */
export function regexLiteral(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Replaces every occurrence of the name / email (any case) in a string. */
export function scrub(text: string, query: { name: string | null; email: string | null }, replacement: string): string {
  let out = text;
  for (const needle of [query.email, query.name]) {
    if (needle) out = out.replace(new RegExp(regexLiteral(needle), "gi"), replacement);
  }
  return out;
}

/** Everything this tenant holds about one person. Read-only. */
export async function findPersonalData(ctx: Ctx, raw: PersonQuery): Promise<PersonMatch> {
  can(ctx, "member.manage");
  const t = createTranslator(ctx.locale);
  const query = normalizeQuery(raw, t);

  const user = query.email ? await db.user.findUnique({ where: { email: query.email } }) : null;
  const membership = user
    ? await db.membership.findUnique({ where: { tenantId_userId: { tenantId: ctx.tenantId, userId: user.id } } })
    : null;
  // Only someone who is (or was, via the audit trail) part of THIS tenant is
  // treated as this tenant's account holder; a stranger's account is never shown.
  const otherTenants = user ? await db.membership.count({ where: { userId: user.id, NOT: { tenantId: ctx.tenantId } } }) : 0;

  const nameOr = query.name
    ? [
        { title: { contains: query.name, mode: "insensitive" as const } },
        { subjectLabel: { contains: query.name, mode: "insensitive" as const } },
      ]
    : [];
  const obligations = await db.obligation.findMany({
    where: {
      tenantId: ctx.tenantId,
      OR: [...nameOr, ...(user && membership ? [{ ownerId: user.id }] : [])],
    },
    include: { evidence: { orderBy: { uploadedAt: "asc" } } },
    orderBy: { validUntil: "asc" },
  });
  const nameRe = query.name ? new RegExp(regexLiteral(query.name), "i") : null;

  const textNeedles = [query.name, query.email].filter((x): x is string => Boolean(x));
  const documents = textNeedles.length
    ? await db.generatedDocument.findMany({
        where: {
          tenantId: ctx.tenantId,
          OR: textNeedles.flatMap((n) => [
            { title: { contains: n, mode: "insensitive" as const } },
            { content: { contains: n, mode: "insensitive" as const } },
          ]),
        },
        select: { id: true, title: true, documentType: true, createdAt: true, obligationId: true },
      })
    : [];

  // Audit rows store before/after as JSON; a name can sit anywhere inside, so
  // this searches their text form. Tenant-scoped like everything else.
  const patterns = textNeedles.map(likePattern);
  const auditRows = await db.$queryRaw<
    { id: string; action: string; entity: string; entityId: string; createdAt: Date; before: unknown; after: unknown; actorId: string | null }[]
  >`
    SELECT id, action, entity, "entityId", "createdAt", before, after, "actorId"
    FROM "AuditLog"
    WHERE "tenantId" = ${ctx.tenantId}
      AND (
        ("actorId" IS NOT NULL AND "actorId" = ${user && membership ? user.id : NO_USER})
        OR before::text ILIKE ANY (${patterns}::text[])
        OR after::text ILIKE ANY (${patterns}::text[])
      )
    ORDER BY "createdAt" ASC
  `;

  const alerts = query.email
    ? await db.alertLog.findMany({
        where: { tenantId: ctx.tenantId, sentTo: { equals: query.email, mode: "insensitive" } },
        select: { id: true, type: true, sentTo: true, sentAt: true, obligationId: true },
        orderBy: { sentAt: "asc" },
      })
    : [];

  const tenant = await db.tenant.findUnique({ where: { id: ctx.tenantId }, select: { alertRecipient: true } });

  return {
    query,
    account:
      user && membership
        ? { userId: user.id, email: user.email, name: user.name, role: membership.role, otherTenants }
        : null,
    obligations: obligations.map((o) => ({
      id: o.id,
      title: o.title,
      subjectLabel: o.subjectLabel,
      type: o.type,
      validUntil: o.validUntil,
      owned: Boolean(user && membership && o.ownerId === user.id),
      named: Boolean(nameRe && (nameRe.test(o.title) || nameRe.test(o.subjectLabel))),
      evidence: o.evidence.map((e) => ({
        id: e.id,
        fileName: e.fileName,
        storagePath: e.storagePath,
        sha256: e.sha256,
        uploadedAt: e.uploadedAt,
      })),
    })),
    documents,
    auditEntries: auditRows.map((r) => ({
      id: r.id,
      action: r.action,
      entity: r.entity,
      entityId: r.entityId,
      createdAt: r.createdAt,
      before: r.before,
      after: r.after,
      byPerson: Boolean(user && membership && r.actorId === user.id),
    })),
    alerts,
    isFallbackRecipient: Boolean(query.email && tenant?.alertRecipient?.toLowerCase() === query.email),
  };
}

/** The Art. 15/20 export: one self-describing JSON document. */
export function buildExport(match: PersonMatch, tenantName: string, now: Date) {
  return {
    format: "GED personal data export",
    version: 1,
    generatedAt: now.toISOString(),
    controller: tenantName,
    processor: "Verumsell SRL — GED (getexpirationdate.com)",
    person: match.query,
    account: match.account
      ? { email: match.account.email, name: match.account.name, role: match.account.role }
      : null,
    isFallbackAlertRecipient: match.isFallbackRecipient,
    obligations: match.obligations.map((o) => ({
      title: o.title,
      subject: o.subjectLabel,
      type: o.type,
      validUntil: o.validUntil.toISOString().slice(0, 10),
      relation: [o.owned ? "owner" : null, o.named ? "named" : null].filter(Boolean),
      evidenceFiles: o.evidence.map((e) => ({
        fileName: e.fileName,
        uploadedAt: e.uploadedAt.toISOString(),
        sha256: e.sha256,
      })),
    })),
    generatedDocuments: match.documents.map((d) => ({
      title: d.title,
      type: d.documentType,
      createdAt: d.createdAt.toISOString(),
    })),
    auditTrail: match.auditEntries.map((a) => ({
      at: a.createdAt.toISOString(),
      action: a.action,
      byThisPerson: a.byPerson,
      before: a.before,
      after: a.after,
    })),
    alertsSent: match.alerts.map((a) => ({ type: a.type, sentTo: a.sentTo, sentAt: a.sentAt.toISOString() })),
  };
}

export function exportCounts(match: PersonMatch) {
  return {
    account: match.account ? 1 : 0,
    obligations: match.obligations.length,
    evidenceFiles: match.obligations.reduce((n, o) => n + o.evidence.length, 0),
    documents: match.documents.length,
    auditEntries: match.auditEntries.length,
    alerts: match.alerts.length,
  };
}

/** Records that an export was produced — counts and a one-way reference only. */
export async function recordExport(ctx: Ctx, match: PersonMatch): Promise<void> {
  can(ctx, "member.manage");
  await db.auditLog.create({
    data: {
      tenantId: ctx.tenantId,
      actorId: ctx.userId,
      action: "gdpr.export",
      entity: "Person",
      entityId: subjectRef(match.query),
      after: exportCounts(match) as Prisma.InputJsonValue,
    },
  });
}

export interface ErasureResult {
  obligationsAnonymised: number;
  obligationsUnassigned: number;
  documentsAnonymised: number;
  auditEntriesAnonymised: number;
  alertsAnonymised: number;
  evidenceRemoved: number;
  membershipRemoved: boolean;
  /** Storage paths to delete after the transaction, when the admin chose to. */
  storagePaths: string[];
  /** The account to delete after the transaction — only if no other tenant has them. */
  deleteAccountId: string | null;
}

/**
 * Erasure, in one transaction. Obligations and dates stay (legal retention);
 * the person's name and email are replaced with `replacement` everywhere this
 * tenant holds them. Storage files and the auth account are removed by the
 * caller afterwards, from what this returns.
 */
export async function erasePersonalData(
  ctx: Ctx,
  raw: PersonQuery,
  opts: { deleteEvidenceFiles: boolean; replacement: string }
): Promise<ErasureResult> {
  const t = createTranslator(ctx.locale);
  const match = await findPersonalData(ctx, raw);
  const { query } = match;
  if (match.account?.userId === ctx.userId) throw new ValidationError(t("team.error.self"));

  // The account id goes too: inside audit JSON ("ownerId": "<uuid>") it is a
  // pseudonymous identifier of the person, and erasure must not leave it.
  const needles = [query.email, query.name, match.account?.userId].filter((x): x is string => Boolean(x));
  const pgPattern = needles.map(regexLiteral).join("|");
  const replacementJson = JSON.stringify(opts.replacement).slice(1, -1); // safe inside a JSON string

  return mutate(
    ctx,
    "member.manage",
    async (tx) => {
      const result: ErasureResult = {
        obligationsAnonymised: 0,
        obligationsUnassigned: 0,
        documentsAnonymised: 0,
        auditEntriesAnonymised: 0,
        alertsAnonymised: 0,
        evidenceRemoved: 0,
        membershipRemoved: false,
        storagePaths: [],
        deleteAccountId: null,
      };

      for (const o of match.obligations) {
        const data: Prisma.ObligationUpdateManyMutationInput & { ownerId?: null } = {};
        if (o.named) {
          data.title = scrub(o.title, query, opts.replacement);
          data.subjectLabel = scrub(o.subjectLabel, query, opts.replacement);
          result.obligationsAnonymised += 1;
        }
        if (o.owned) {
          data.ownerId = null;
          result.obligationsUnassigned += 1;
        }
        await tx.obligation.updateMany({ where: { id: o.id, tenantId: ctx.tenantId }, data });

        // The files of an obligation that names the person are about them.
        if (opts.deleteEvidenceFiles && o.named && o.evidence.length > 0) {
          await tx.evidence.deleteMany({ where: { obligationId: o.id, obligation: { tenantId: ctx.tenantId } } });
          result.evidenceRemoved += o.evidence.length;
          result.storagePaths.push(...o.evidence.map((e) => e.storagePath));
        }
      }

      for (const d of match.documents) {
        const doc = await tx.generatedDocument.findFirst({ where: { id: d.id, tenantId: ctx.tenantId } });
        if (!doc) continue;
        await tx.generatedDocument.update({
          where: { id: doc.id },
          data: { title: scrub(doc.title, query, opts.replacement), content: scrub(doc.content, query, opts.replacement) },
        });
        result.documentsAnonymised += 1;
      }

      if (match.auditEntries.length > 0) {
        const ids = match.auditEntries.map((a) => a.id);
        // Text replacement inside the JSON, any case; and unlink the actor.
        result.auditEntriesAnonymised = await tx.$executeRaw`
          UPDATE "AuditLog"
          SET before = CASE WHEN before IS NULL THEN NULL
                ELSE regexp_replace(before::text, ${pgPattern}, ${replacementJson}, 'gi')::jsonb END,
              after = CASE WHEN after IS NULL THEN NULL
                ELSE regexp_replace(after::text, ${pgPattern}, ${replacementJson}, 'gi')::jsonb END,
              "actorId" = CASE WHEN "actorId" = ${match.account?.userId ?? NO_USER} THEN NULL ELSE "actorId" END
          WHERE "tenantId" = ${ctx.tenantId} AND id = ANY (${ids}::text[])
        `;
      }

      if (query.email) {
        const { count } = await tx.alertLog.updateMany({
          where: { tenantId: ctx.tenantId, sentTo: { equals: query.email, mode: "insensitive" } },
          data: { sentTo: opts.replacement },
        });
        result.alertsAnonymised = count;
        if (match.isFallbackRecipient) {
          await tx.tenant.update({ where: { id: ctx.tenantId }, data: { alertRecipient: null } });
        }
      }

      if (match.account) {
        await tx.membership.delete({
          where: { tenantId_userId: { tenantId: ctx.tenantId, userId: match.account.userId } },
        });
        result.membershipRemoved = true;
        if (match.account.otherTenants === 0) result.deleteAccountId = match.account.userId;
      }

      return result;
    },
    (r) => ({
      action: "gdpr.erasure",
      entity: "Person",
      entityId: subjectRef(query),
      after: {
        obligationsAnonymised: r.obligationsAnonymised,
        obligationsUnassigned: r.obligationsUnassigned,
        documentsAnonymised: r.documentsAnonymised,
        auditEntriesAnonymised: r.auditEntriesAnonymised,
        alertsAnonymised: r.alertsAnonymised,
        evidenceRemoved: r.evidenceRemoved,
        membershipRemoved: r.membershipRemoved,
        accountDeleted: r.deleteAccountId !== null,
      },
    })
  );
}

/**
 * The last step, outside the tenant's transaction: the app User row and the
 * Supabase login of someone no tenant has any more. Their remaining
 * references (audit actor, owner) are SetNull by the schema.
 */
export async function deleteOrphanAccount(userId: string): Promise<void> {
  const remaining = await db.membership.count({ where: { userId } });
  if (remaining > 0) return;
  await db.user.delete({ where: { id: userId } }).catch(() => undefined);
}
