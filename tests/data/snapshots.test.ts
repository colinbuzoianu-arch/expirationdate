import { beforeEach, describe, expect, it, vi } from "vitest";

const mock = {
  tenant: { findMany: vi.fn() },
  auditLog: { findFirst: vi.fn(), create: vi.fn() },
  obligation: { count: vi.fn() },
};
vi.mock("@/lib/db", () => ({ db: mock }));

const { recordComplianceSnapshots } = await import("@/lib/data/snapshots");
const NOW = new Date("2026-12-11T07:00:00Z");

beforeEach(() => {
  for (const g of Object.values(mock)) for (const fn of Object.values(g)) fn.mockReset();
  mock.tenant.findMany.mockResolvedValue([
    { id: "t1", expiringSoonDays: 60 },
    { id: "t2", expiringSoonDays: 60 },
    { id: "t3", expiringSoonDays: 60 },
  ]);
});

describe("daily compliance snapshots", () => {
  it("writes one per tenant per day, skipping days already written and empty registers", async () => {
    mock.auditLog.findFirst.mockImplementation(async ({ where }) => (where.tenantId === "t2" ? { id: "x" } : null));
    // t1: 2 overdue, 3 soon, 15 valid → 75%. t3: empty.
    mock.obligation.count.mockImplementation(async ({ where }) => {
      if (where.tenantId === "t3") return 0;
      if (where.validUntil.lt && !where.validUntil.gte) return 2;
      if (where.validUntil.lt && where.validUntil.gte) return 3;
      return 15;
    });

    expect(await recordComplianceSnapshots(NOW)).toEqual({ written: 1 });
    expect(mock.tenant.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { isDemo: false } }));
    expect(mock.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: "t1",
        action: "compliance.snapshot",
        entityId: "t1:2026-12-11",
        after: { day: "2026-12-11", valid: 15, soon: 3, overdue: 2, percent: 75 },
      }),
    });
  });
});
