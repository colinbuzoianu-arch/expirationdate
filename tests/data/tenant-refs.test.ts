import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/auth/ctx";

const tx = {
  membership: { findUnique: vi.fn() },
  site: { findFirst: vi.fn() },
  obligation: { create: vi.fn(), update: vi.fn(), findFirst: vi.fn() },
  evidence: { create: vi.fn() },
  auditLog: { create: vi.fn() },
};
vi.mock("@/lib/db", () => ({ db: { $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) } }));

const { createObligation, updateObligation } = await import("@/lib/data/obligations");
const { createEvidence, isTenantEvidencePath } = await import("@/lib/data/evidence");
const { NotFoundError, ValidationError } = await import("@/lib/errors");

const ctx = {
  userId: "u1", tenantId: "tenant-A", role: "ADMIN", isDemo: false, expiringSoonDays: 60,
  locale: "ro", tenantName: "T", alertsEnabled: true, userName: null, userEmail: "a@b.ro",
} as Ctx;

const base = {
  type: "TRAINING" as const, subjectType: "PERSON" as const, subjectLabel: "Ion", title: "Instruire",
  validUntil: new Date("2027-01-01"), siteId: null, area: null, issuedOn: null, validFrom: null, recurrence: null,
};

beforeEach(() => {
  for (const g of Object.values(tx)) for (const fn of Object.values(g)) fn.mockReset();
  tx.obligation.create.mockResolvedValue({ id: "ob1" });
  tx.obligation.update.mockResolvedValue({ id: "ob1" });
  tx.obligation.findFirst.mockResolvedValue({ id: "ob1", tenantId: "tenant-A" });
});

describe("an obligation only points at its own tenant's people and sites", () => {
  it("refuses an owner who isn't a member of this tenant — on create and on update", async () => {
    tx.membership.findUnique.mockResolvedValue(null);
    await expect(createObligation(ctx, { ...base, ownerId: "stranger" })).rejects.toBeInstanceOf(NotFoundError);
    await expect(updateObligation(ctx, "ob1", { ...base, ownerId: "stranger" })).rejects.toBeInstanceOf(NotFoundError);
    expect(tx.membership.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tenantId_userId: { tenantId: "tenant-A", userId: "stranger" } } })
    );
    expect(tx.obligation.create).not.toHaveBeenCalled();
    expect(tx.obligation.update).not.toHaveBeenCalled();
  });

  it("refuses a site from another tenant", async () => {
    tx.site.findFirst.mockResolvedValue(null);
    await expect(createObligation(ctx, { ...base, ownerId: null, siteId: "site-of-B" })).rejects.toBeInstanceOf(NotFoundError);
    expect(tx.site.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "site-of-B", tenantId: "tenant-A" } }));
  });

  it("accepts a member and an own site, and no owner at all", async () => {
    tx.membership.findUnique.mockResolvedValue({ id: "m" });
    tx.site.findFirst.mockResolvedValue({ id: "s" });
    await createObligation(ctx, { ...base, ownerId: "u2", siteId: "s" });
    await updateObligation(ctx, "ob1", { ...base, ownerId: null });
    expect(tx.obligation.create).toHaveBeenCalledTimes(1);
    expect(tx.obligation.update).toHaveBeenCalledTimes(1);
  });
});

describe("evidence only points into the tenant's own storage folder", () => {
  it("accepts the tenant's own paths", () => {
    expect(isTenantEvidencePath("tenant-A", "tenants/tenant-A/obligations/ob1/x-cert.pdf")).toBe(true);
    expect(isTenantEvidencePath("tenant-A", "tenants/tenant-A/shared/f-sheet.pdf")).toBe(true);
  });

  it("refuses other tenants, path walks and lookalike prefixes", () => {
    expect(isTenantEvidencePath("tenant-A", "tenants/tenant-B/obligations/ob1/x.pdf")).toBe(false);
    expect(isTenantEvidencePath("tenant-A", "tenants/tenant-A/../tenant-B/x.pdf")).toBe(false);
    expect(isTenantEvidencePath("tenant-A", "tenants/tenant-AB/x.pdf")).toBe(false);
    expect(isTenantEvidencePath("tenant-A", "tenants/tenant-A//x.pdf")).toBe(false);
  });

  it("is enforced by createEvidence for every caller", async () => {
    await expect(
      createEvidence(ctx, { obligationId: "ob1", fileName: "x.pdf", storagePath: "tenants/tenant-B/x.pdf", sha256: "a" })
    ).rejects.toBeInstanceOf(ValidationError);
    expect(tx.evidence.create).not.toHaveBeenCalled();
  });
});
