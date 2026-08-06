/**
 * TENANT ISOLATION — where it is actually enforced, and where it is not.
 *
 * Prisma connects to Postgres as the Supabase `postgres` role. That role
 * owns every table in this schema, so Postgres row-level security has NO
 * effect on queries made through Prisma — RLS only constrains the `anon`
 * and `authenticated` Postgres roles (anything arriving via supabase-js or
 * PostgREST with the public anon key). If a future brief, doc, or teammate
 * says "RLS isolates tenants here," they're wrong for this stack. Say so
 * out loud before anyone builds on top of that assumption.
 *
 * There are two layers. Only the first is load-bearing:
 *
 *   1. LOAD-BEARING — this module and its siblings (obligations.ts, sites.ts,
 *      tenants.ts, audit.ts). Every exported read takes a Ctx first and
 *      filters by ctx.tenantId; every write goes through mutate() below,
 *      which does the same inside a transaction. No page, component, or
 *      server action ever imports lib/db directly — lib/db.ts is importable
 *      ONLY from lib/data/* and prisma/seed*.ts, enforced mechanically by
 *      the no-restricted-imports ESLint rule in .eslintrc.json (which now
 *      fails the build — see next.config.mjs, eslint.ignoreDuringBuilds is
 *      false). tests/tenant-isolation.test.ts asserts this layer actually
 *      holds: tenant A's Ctx never sees tenant B's rows.
 *
 *   2. DEFENCE IN DEPTH — Postgres RLS (see the *_rls migration): enabled,
 *      deny-by-default, no policies, anon/authenticated revoked on every
 *      table. This protects against a leaked anon key or a future
 *      client-side supabase-js query we haven't written yet. It does NOT
 *      protect against a bug in layer 1 — that bug runs as the `postgres`
 *      role, which RLS was never watching.
 */

import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { can, type Permission } from "@/lib/auth/rbac";
import { DemoReadOnlyError } from "@/lib/errors";
import type { Ctx } from "@/lib/auth/ctx";
import { writeAudit, type AuditEntry } from "./audit";

export * from "./obligations";
export * from "./sites";
export * from "./tenants";
export * from "./setup";
export * from "./evidence";
export * from "./alerts";
export * from "./documents";
export * from "./import";
export { writeAudit, listAuditLog } from "./audit";

/**
 * Every write in the app goes through this, in order:
 *   (a) refuse if the tenant is the read-only demo — checked BEFORE the
 *       permission, so the demo's read-only guarantee never depends on the
 *       caller's role happening to be right;
 *   (b) check the permission — throws ForbiddenError, never returns false;
 *   (c) run the mutation inside a transaction;
 *   (d) write the AuditLog row in that same transaction — an audit row
 *       written outside it is a lie waiting to happen if the mutation
 *       itself then fails and rolls back.
 *
 * `audit` may be one entry, an array of entries, or a function of the
 * mutation's result producing either — most mutations don't know the
 * affected entityId until after they run (e.g. a newly created row's id),
 * and a bulk mutation (the register builder's "create everything the user
 * checked" confirm step) needs one audit row per created record, all inside
 * the same transaction as the rows themselves.
 *
 * `opts.allowDemo` is a narrow, explicit escape hatch from (a) — used by
 * exactly one call site today (saveGeneratedDocument): letting demo visitors
 * generate-and-save a real draft document is a deliberate product choice
 * (the demo tenant is fully deleted and recreated every night, so nothing
 * a visitor writes survives past the next reset). It is opt-in per call
 * site and defaults to off, so every other write in the app — the other
 * ~15 callers of mutate() — keeps the unconditional demo block exactly as
 * before. When allowDemo lets a demo Ctx through, the permission check is
 * skipped too: the demo membership is always VIEWER, which would never
 * pass obligation.create anyway, so checking it here would just silently
 * defeat the exception this option exists to grant.
 */
export async function mutate<T>(
  ctx: Ctx,
  permission: Permission,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  audit: AuditEntry | AuditEntry[] | ((result: T) => AuditEntry | AuditEntry[]),
  opts?: { allowDemo?: boolean }
): Promise<T> {
  if (ctx.isDemo) {
    if (!opts?.allowDemo) throw new DemoReadOnlyError();
  } else {
    can(ctx, permission);
  }

  return db.$transaction(async (tx) => {
    const result = await fn(tx);
    const entries = typeof audit === "function" ? audit(result) : audit;
    for (const entry of Array.isArray(entries) ? entries : [entries]) {
      await writeAudit(tx, ctx, entry);
    }
    return result;
  });
}
