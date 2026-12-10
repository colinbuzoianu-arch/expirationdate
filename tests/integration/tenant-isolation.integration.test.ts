// Runs the same isolation assertions as tests/tenant-isolation.test.ts, but
// against real Postgres instead of the in-memory fake. The fake proves the
// filtering logic in lib/data/* is correct; this proves the actual stack —
// Prisma, the connection pooler, real constraints — behaves the same way.
// Creates two disposable tenants, asserts, then deletes them; never touches
// the real "Verumsell" or "demo" tenants.

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import type { Ctx } from "@/lib/auth/ctx";
import { NotFoundError } from "@/lib/errors";
import {
  listObligations,
  getObligation,
  createObligation,
  updateObligation,
  removeObligation,
} from "@/lib/data/obligations";

const hasDb = !!process.env.DATABASE_URL;

describe.skipIf(!hasDb)("tenant isolation — integration (real Postgres)", () => {
  const suffix = randomUUID().slice(0, 8);

  let tenantAId: string;
  let tenantBId: string;
  let userAId: string;
  let obligationAId: string;
  let obligationBId: string;
  let ctxA: Ctx;

  beforeAll(async () => {
    const tenantA = await db.tenant.create({
      data: { name: "Integration Test Tenant A", slug: `test-iso-a-${suffix}`, country: "RO" },
    });
    const tenantB = await db.tenant.create({
      data: { name: "Integration Test Tenant B", slug: `test-iso-b-${suffix}`, country: "RO" },
    });
    tenantAId = tenantA.id;
    tenantBId = tenantB.id;

    userAId = randomUUID();
    await db.user.create({ data: { id: userAId, email: `iso-test-${suffix}@example.invalid` } });
    await db.membership.create({ data: { tenantId: tenantAId, userId: userAId, role: "ADMIN" } });

    const obA = await db.obligation.create({
      data: {
        tenantId: tenantAId,
        type: "TRAINING",
        subjectType: "PERSON",
        subjectLabel: "Integration A",
        title: "Integration test A",
        validUntil: new Date(),
      },
    });
    const obB = await db.obligation.create({
      data: {
        tenantId: tenantBId,
        type: "TRAINING",
        subjectType: "PERSON",
        subjectLabel: "Integration B",
        title: "Integration test B",
        validUntil: new Date(),
      },
    });
    obligationAId = obA.id;
    obligationBId = obB.id;

    ctxA = { userId: userAId, tenantId: tenantAId, role: "ADMIN", isDemo: false, expiringSoonDays: 60, locale: "en", tenantName: "A Co", alertsEnabled: true, userName: null, userEmail: "a@example.com" };
  });

  afterAll(async () => {
    await db.tenant.deleteMany({ where: { id: { in: [tenantAId, tenantBId] } } }); // cascades
    await db.user.deleteMany({ where: { id: userAId } });
    await db.$disconnect();
  });

  it("listObligations never returns another tenant's rows", async () => {
    const rows = await listObligations(ctxA);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.tenantId === tenantAId)).toBe(true);
    expect(rows.some((r) => r.id === obligationBId)).toBe(false);
  });

  it("getObligation with tenant A's ctx and tenant B's id throws NotFoundError", async () => {
    await expect(getObligation(ctxA, obligationBId)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("getObligation succeeds for the caller's own tenant", async () => {
    const row = await getObligation(ctxA, obligationAId);
    expect(row.id).toBe(obligationAId);
  });

  it("createObligation stamps ctx.tenantId against real Postgres", async () => {
    const created = await createObligation(ctxA, {
      type: "TRAINING",
      subjectType: "PERSON",
      subjectLabel: "x",
      title: "x",
      validUntil: new Date(),
    });
    expect(created.tenantId).toBe(tenantAId);
    await removeObligation(ctxA, created.id);
  });

  it("updateObligation on another tenant's id throws NotFoundError and changes nothing", async () => {
    await expect(updateObligation(ctxA, obligationBId, { title: "hijacked" })).rejects.toBeInstanceOf(
      NotFoundError
    );
    const stillB = await db.obligation.findUnique({ where: { id: obligationBId } });
    expect(stillB?.title).toBe("Integration test B");
  });
});
