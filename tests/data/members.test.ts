import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/auth/ctx";

const tx = {
  membership: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  user: { upsert: vi.fn() },
  obligation: { updateMany: vi.fn() },
  auditLog: { create: vi.fn() },
};

vi.mock("@/lib/db", () => ({
  db: {
    $transaction: (fn: (t: typeof tx) => unknown) => fn(tx),
    membership: { findMany: vi.fn(), findUnique: vi.fn() },
    obligation: { groupBy: vi.fn() },
    user: { findUnique: vi.fn() },
  },
}));

const { addMember, removeMember, updateMemberRole } = await import("@/lib/data/members");
const { ForbiddenError, DemoReadOnlyError, ValidationError } = await import("@/lib/errors");

function ctx(overrides: Partial<Ctx> = {}): Ctx {
  return {
    userId: "admin-1",
    tenantId: "tenant-A",
    role: "ADMIN",
    isDemo: false,
    expiringSoonDays: 60,
    locale: "ro",
    tenantName: "Metalica Vest SRL",
    alertsEnabled: true,
    userName: "Elena",
    userEmail: "elena@mv.ro",
    ...overrides,
  };
}

beforeEach(() => {
  for (const group of Object.values(tx)) for (const fn of Object.values(group)) fn.mockReset();
});

describe("removing a member", () => {
  it("unassigns their obligations in this tenant only, then drops the membership", async () => {
    tx.membership.findUnique.mockResolvedValue({
      id: "m-2",
      role: "MANAGER",
      user: { email: "victor@mv.ro" },
    });
    tx.obligation.updateMany.mockResolvedValue({ count: 4 });

    const result = await removeMember(ctx(), "user-2");

    expect(result).toEqual({ email: "victor@mv.ro", unassigned: 4 });
    expect(tx.obligation.updateMany).toHaveBeenCalledWith({
      where: { tenantId: "tenant-A", ownerId: "user-2" },
      data: { ownerId: null },
    });
    expect(tx.membership.delete).toHaveBeenCalledWith({ where: { id: "m-2" } });
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "member.removed", tenantId: "tenant-A" }),
      })
    );
  });

  it("looks the membership up inside the caller's tenant", async () => {
    tx.membership.findUnique.mockResolvedValue(null);
    await expect(removeMember(ctx(), "user-from-B")).rejects.toThrow();
    expect(tx.membership.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId_userId: { tenantId: "tenant-A", userId: "user-from-B" } },
      })
    );
  });
});

describe("guards", () => {
  it("never lets you remove or demote yourself — the tenant always keeps an admin", async () => {
    await expect(removeMember(ctx(), "admin-1")).rejects.toBeInstanceOf(ValidationError);
    await expect(updateMemberRole(ctx(), "admin-1", "VIEWER")).rejects.toBeInstanceOf(ValidationError);
    expect(tx.membership.delete).not.toHaveBeenCalled();
  });

  it("refuses managers and viewers", async () => {
    await expect(updateMemberRole(ctx({ role: "MANAGER" }), "user-2", "ADMIN")).rejects.toBeInstanceOf(
      ForbiddenError
    );
    await expect(removeMember(ctx({ role: "VIEWER" }), "user-2")).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("keeps the demo read-only", async () => {
    await expect(
      addMember(ctx({ isDemo: true }), { userId: "u", email: "x@y.ro", role: "VIEWER" })
    ).rejects.toBeInstanceOf(DemoReadOnlyError);
  });

  it("refuses to add someone twice, in the tenant's language", async () => {
    tx.membership.findUnique.mockResolvedValue({ id: "m-9" });
    await expect(
      addMember(ctx(), { userId: "user-9", email: "Victor@MV.ro ", role: "MANAGER" })
    ).rejects.toThrow("victor@mv.ro face deja parte din echipă.");
  });
});

describe("adding a member", () => {
  it("creates the app user if needed and the membership with the chosen role", async () => {
    tx.membership.findUnique.mockResolvedValue(null);
    tx.membership.create.mockResolvedValue({ id: "m-new" });

    await addMember(ctx(), { userId: "user-3", email: "  Ana@MV.ro", role: "VIEWER" });

    expect(tx.user.upsert).toHaveBeenCalledWith({
      where: { id: "user-3" },
      create: { id: "user-3", email: "ana@mv.ro" },
      update: {},
    });
    expect(tx.membership.create).toHaveBeenCalledWith({
      data: { tenantId: "tenant-A", userId: "user-3", role: "VIEWER" },
    });
  });
});
