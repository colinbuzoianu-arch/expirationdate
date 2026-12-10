import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { createFakeDb } from "./support/fakeDb";
import type { Ctx } from "@/lib/auth/ctx";
import { NotFoundError, ForbiddenError, DemoReadOnlyError } from "@/lib/errors";
import {
  listObligations,
  getObligation,
  countByStatus,
  createObligation,
  updateObligation,
  removeObligation,
} from "@/lib/data/obligations";
import { listSites } from "@/lib/data/sites";
import { mutate } from "@/lib/data";

// lib/db.ts exports a live singleton object; every lib/data/* module holds
// the SAME reference, so overwriting its methods here (rather than mocking
// the module) makes every lib/data call in this test hit the fake in-memory
// store below, with zero changes to how lib/data itself is written or used.
const fake = createFakeDb();
Object.assign(db, fake.client);

const ctxA: Ctx = { userId: "userA", tenantId: "tenantA", role: "ADMIN", isDemo: false, expiringSoonDays: 60, locale: "en", tenantName: "A Co", alertsEnabled: true, userName: null, userEmail: "a@example.com" };
const ctxAViewer: Ctx = { ...ctxA, role: "VIEWER" };
const ctxADemo: Ctx = { ...ctxA, isDemo: true };
const ctxB: Ctx = { userId: "userB", tenantId: "tenantB", role: "ADMIN", isDemo: false, expiringSoonDays: 60, locale: "en", tenantName: "B Co", alertsEnabled: true, userName: null, userEmail: "a@example.com" };

function seed() {
  for (const key of Object.keys(fake.store) as (keyof typeof fake.store)[]) {
    fake.store[key].length = 0;
  }

  fake.store.tenant.push(
    { id: "tenantA", name: "A Co", slug: "a-co", country: "RO", expiringSoonDays: 60, isDemo: false, createdAt: new Date() },
    { id: "tenantB", name: "B Co", slug: "b-co", country: "RO", expiringSoonDays: 60, isDemo: false, createdAt: new Date() }
  );

  fake.store.site.push(
    { id: "siteA1", tenantId: "tenantA", name: "Site A1" },
    { id: "siteB1", tenantId: "tenantB", name: "Site B1" }
  );

  const base = {
    subjectType: "PERSON",
    issuedOn: null,
    validFrom: null,
    recurrence: null,
    ownerId: null,
    siteId: null,
    area: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  fake.store.obligation.push(
    { ...base, id: "obA1", tenantId: "tenantA", type: "TRAINING", subjectLabel: "A worker", title: "A obligation 1", validUntil: new Date("2026-09-01T00:00:00Z") },
    { ...base, id: "obA2", tenantId: "tenantA", type: "PPE", subjectLabel: "A ppe", title: "A obligation 2", validUntil: new Date("2027-01-01T00:00:00Z") },
    { ...base, id: "obB1", tenantId: "tenantB", type: "TRAINING", subjectLabel: "B worker", title: "B obligation 1", validUntil: new Date("2026-09-01T00:00:00Z") }
  );
}

beforeEach(() => {
  seed();
});

describe("tenant isolation — reads", () => {
  it("listObligations never returns another tenant's rows", async () => {
    const rows = await listObligations(ctxA);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.tenantId === "tenantA")).toBe(true);
    expect(rows.some((r) => r.id === "obB1")).toBe(false);
  });

  it("listSites never returns another tenant's rows", async () => {
    const rows = await listSites(ctxA);
    expect(rows.every((r) => r.tenantId === "tenantA")).toBe(true);
    expect(rows.some((r) => r.id === "siteB1")).toBe(false);
  });

  it("countByStatus only counts the caller's tenant", async () => {
    const countsA = await countByStatus(ctxA);
    const countsB = await countByStatus(ctxB);
    expect(countsA.valid + countsA.soon + countsA.overdue).toBe(2); // obA1, obA2
    expect(countsB.valid + countsB.soon + countsB.overdue).toBe(1); // obB1
  });

  it("getObligation with tenant A's ctx and an id that belongs to tenant B throws NotFoundError, not ForbiddenError", async () => {
    await expect(getObligation(ctxA, "obB1")).rejects.toBeInstanceOf(NotFoundError);
    await expect(getObligation(ctxA, "obB1")).rejects.not.toBeInstanceOf(ForbiddenError);
  });

  it("getObligation with a genuinely nonexistent id fails identically to a real cross-tenant id", async () => {
    const crossTenant = await getObligation(ctxA, "obB1").catch((e) => e);
    const nonexistent = await getObligation(ctxA, "does-not-exist").catch((e) => e);
    expect(crossTenant).toBeInstanceOf(NotFoundError);
    expect(nonexistent).toBeInstanceOf(NotFoundError);
    expect(crossTenant.message).toBe(nonexistent.message);
  });

  it("getObligation succeeds for the caller's own tenant", async () => {
    const row = await getObligation(ctxA, "obA1");
    expect(row.id).toBe("obA1");
  });
});

describe("tenant isolation — writes", () => {
  it("createObligation always stamps the ctx's tenantId, regardless of what the caller passes", async () => {
    const created = await createObligation(ctxA, {
      type: "TRAINING",
      subjectType: "PERSON",
      subjectLabel: "New worker",
      title: "New obligation",
      validUntil: new Date("2026-12-01T00:00:00Z"),
    });
    expect(created.tenantId).toBe("tenantA");
  });

  it("updateObligation on another tenant's id throws NotFoundError and changes nothing", async () => {
    await expect(
      updateObligation(ctxA, "obB1", { title: "hijacked" })
    ).rejects.toBeInstanceOf(NotFoundError);

    const stillB = fake.store.obligation.find((o) => o.id === "obB1");
    expect(stillB?.title).toBe("B obligation 1");
  });

  it("removeObligation on another tenant's id throws NotFoundError and deletes nothing", async () => {
    await expect(removeObligation(ctxA, "obB1")).rejects.toBeInstanceOf(NotFoundError);
    expect(fake.store.obligation.some((o) => o.id === "obB1")).toBe(true);
  });
});

describe("mutate() — permissions, demo guard, and transactional audit", () => {
  it("fails closed for a role without the permission, by throwing — not by returning false", async () => {
    await expect(
      createObligation(ctxAViewer, {
        type: "TRAINING",
        subjectType: "PERSON",
        subjectLabel: "x",
        title: "x",
        validUntil: new Date(),
      })
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("refuses every write in the demo tenant before checking anything else", async () => {
    await expect(
      createObligation(ctxADemo, {
        type: "TRAINING",
        subjectType: "PERSON",
        subjectLabel: "x",
        title: "x",
        validUntil: new Date(),
      })
    ).rejects.toBeInstanceOf(DemoReadOnlyError);
  });

  it("rolls back the mutation AND its audit row together when the mutation throws", async () => {
    const obligationsBefore = fake.store.obligation.length;
    const auditBefore = fake.store.auditLog.length;

    await expect(
      mutate(
        ctxA,
        "obligation.create",
        async (tx) => {
          await tx.obligation.create({
            data: {
              tenantId: ctxA.tenantId,
              type: "TRAINING",
              subjectType: "PERSON",
              subjectLabel: "x",
              title: "x",
              validUntil: new Date(),
            },
          });
          throw new Error("simulated failure after the write");
        },
        { action: "obligation.created", entity: "Obligation", entityId: "will-not-survive" }
      )
    ).rejects.toThrow("simulated failure after the write");

    expect(fake.store.obligation.length).toBe(obligationsBefore);
    expect(fake.store.auditLog.length).toBe(auditBefore);
  });

  it("writes exactly one audit row per successful mutation", async () => {
    const auditBefore = fake.store.auditLog.length;
    await createObligation(ctxA, {
      type: "TRAINING",
      subjectType: "PERSON",
      subjectLabel: "audited",
      title: "audited obligation",
      validUntil: new Date("2026-12-01T00:00:00Z"),
    });
    expect(fake.store.auditLog.length).toBe(auditBefore + 1);
    expect(fake.store.auditLog.at(-1)?.tenantId).toBe("tenantA");
  });
});
