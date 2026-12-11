import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/auth/ctx";

const tx = {
  obligation: { findMany: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  membership: { findUnique: vi.fn() },
  evidence: { create: vi.fn() },
  auditLog: { create: vi.fn() },
};

vi.mock("@/lib/db", () => ({
  db: { $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) },
}));

const { renewMany, reassignMany, attachEvidenceToMany, BULK_LIMIT } = await import("@/lib/data/bulk");
const { ForbiddenError, DemoReadOnlyError, ValidationError, NotFoundError } = await import("@/lib/errors");

function ctx(overrides: Partial<Ctx> = {}): Ctx {
  return {
    userId: "u-admin",
    tenantId: "tenant-A",
    role: "MANAGER",
    isDemo: false,
    expiringSoonDays: 60,
    locale: "ro",
    tenantName: "Metalica Vest SRL",
    alertsEnabled: true,
    userName: null,
    userEmail: "x@y.ro",
    ...overrides,
  };
}

const auditActions = () => tx.auditLog.create.mock.calls.map((c) => c[0].data.action);

beforeEach(() => {
  for (const group of Object.values(tx)) for (const fn of Object.values(group)) fn.mockReset();
});

describe("bulk renew", () => {
  it("moves each recurring obligation one cycle on, skips one-offs, audits each", async () => {
    tx.obligation.findMany.mockResolvedValue([
      { id: "a", validUntil: new Date("2026-12-20T00:00:00Z"), recurrence: "P1Y" },
      { id: "b", validUntil: new Date("2026-12-31T00:00:00Z"), recurrence: "P6M" },
      { id: "c", validUntil: new Date("2026-12-24T00:00:00Z"), recurrence: null },
    ]);

    const result = await renewMany(ctx(), ["a", "b", "c", "a"]);

    expect(result).toEqual({ renewed: 2, skippedNoRecurrence: 1 });
    expect(tx.obligation.findMany).toHaveBeenCalledWith({
      where: { id: { in: ["a", "b", "c"] }, tenantId: "tenant-A" },
    });
    expect(tx.obligation.update).toHaveBeenCalledWith({
      where: { id: "a" },
      data: { validUntil: new Date("2027-12-20T00:00:00Z") },
    });
    expect(auditActions()).toEqual(["obligation.renewed", "obligation.renewed"]);
  });

  it("refuses viewers, the demo, an empty selection and an oversized one", async () => {
    await expect(renewMany(ctx({ role: "VIEWER" }), ["a"])).rejects.toBeInstanceOf(ForbiddenError);
    await expect(renewMany(ctx({ isDemo: true }), ["a"])).rejects.toBeInstanceOf(DemoReadOnlyError);
    await expect(renewMany(ctx(), [])).rejects.toBeInstanceOf(ValidationError);
    const many = Array.from({ length: BULK_LIMIT + 1 }, (_, i) => `id-${i}`);
    await expect(renewMany(ctx(), many)).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("bulk reassign", () => {
  it("only hands obligations to a member of the same tenant", async () => {
    tx.membership.findUnique.mockResolvedValue(null);
    await expect(reassignMany(ctx(), ["a"], "stranger")).rejects.toBeInstanceOf(NotFoundError);
    expect(tx.membership.findUnique).toHaveBeenCalledWith({
      where: { tenantId_userId: { tenantId: "tenant-A", userId: "stranger" } },
    });
    expect(tx.obligation.updateMany).not.toHaveBeenCalled();
  });

  it("updates only rows whose owner actually changes, and audits those", async () => {
    tx.membership.findUnique.mockResolvedValue({ id: "m" });
    tx.obligation.findMany.mockResolvedValue([
      { id: "a", ownerId: "victor" },
      { id: "b", ownerId: null },
      { id: "c", ownerId: "elena" },
    ]);

    const result = await reassignMany(ctx(), ["a", "b", "c"], "elena");

    expect(result).toEqual({ updated: 2 });
    expect(tx.obligation.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["a", "b"] }, tenantId: "tenant-A" },
      data: { ownerId: "elena" },
    });
    expect(auditActions()).toEqual(["obligation.updated", "obligation.updated"]);
  });

  it("can unassign without a membership lookup", async () => {
    tx.obligation.findMany.mockResolvedValue([{ id: "a", ownerId: "victor" }]);
    await reassignMany(ctx(), ["a"], null);
    expect(tx.membership.findUnique).not.toHaveBeenCalled();
    expect(tx.obligation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { ownerId: null } })
    );
  });
});

describe("one file attached to many", () => {
  const file = {
    fileName: "prezenta-instruire.pdf",
    storagePath: "tenants/tenant-A/shared/f1-prezenta-instruire.pdf",
    sha256: "a".repeat(64),
  };

  it("creates one evidence row and one audit row per obligation in the tenant", async () => {
    tx.obligation.findMany.mockResolvedValue([{ id: "a" }, { id: "b" }]);
    tx.evidence.create.mockImplementation(async ({ data }) => ({ id: `ev-${data.obligationId}` }));

    expect(await attachEvidenceToMany(ctx(), ["a", "b", "zz-other-tenant"], file)).toEqual({ attached: 2 });
    expect(tx.evidence.create).toHaveBeenCalledTimes(2);
    expect(auditActions()).toEqual(["evidence.uploaded", "evidence.uploaded"]);
  });

  it("refuses a file stored outside this tenant's folder", async () => {
    await expect(
      attachEvidenceToMany(ctx(), ["a"], { ...file, storagePath: "tenants/tenant-B/shared/x.pdf" })
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      attachEvidenceToMany(ctx(), ["a"], { ...file, storagePath: "tenants/tenant-A/../tenant-B/x.pdf" })
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(attachEvidenceToMany(ctx(), ["a"], { ...file, sha256: "nope" })).rejects.toBeInstanceOf(
      ValidationError
    );
    expect(tx.evidence.create).not.toHaveBeenCalled();
  });
});
