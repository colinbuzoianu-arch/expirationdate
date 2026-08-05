import { describe, it, expect, vi, beforeEach } from "vitest";

// Variable names must start with "mock" — Vitest hoists vi.mock() above
// imports but special-cases these so the factory can still reference them.
const mockTenantFindMany = vi.fn();
const mockObligationFindMany = vi.fn();
const mockAlertLogFindMany = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    tenant: { findMany: mockTenantFindMany },
    obligation: { findMany: mockObligationFindMany },
    alertLog: { findMany: mockAlertLogFindMany },
  },
}));

const { findAlertCandidates } = await import("@/lib/data/alerts");
const { resolveRecipient } = await import("@/lib/alerts/engine");

const NOW = new Date(Date.UTC(2026, 7, 5)); // 2026-08-05, UTC midnight

function daysFromNow(days: number): Date {
  return new Date(NOW.getTime() + days * 86_400_000);
}

const TENANT = { id: "tenant_1", alertRecipient: "fallback@site.com" };

function obligation(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: "obl_1",
    tenantId: TENANT.id,
    title: "Fire extinguisher inspection",
    validUntil: daysFromNow(60),
    catalogueId: null,
    owner: { email: "owner@site.com" },
    ...overrides,
  };
}

beforeEach(() => {
  mockTenantFindMany.mockReset();
  mockObligationFindMany.mockReset();
  mockAlertLogFindMany.mockReset();
  mockTenantFindMany.mockResolvedValue([TENANT]);
  mockAlertLogFindMany.mockResolvedValue([]);
});

describe("findAlertCandidates — tenant query shape", () => {
  it("excludes demo tenants and tenants with alerts disabled at the query level", async () => {
    mockObligationFindMany.mockResolvedValue([]);
    await findAlertCandidates(NOW);
    expect(mockTenantFindMany).toHaveBeenCalledWith({
      where: { isDemo: false, alertsEnabled: true },
    });
  });
});

describe("findAlertCandidates — reminder windows", () => {
  it("proposes a reminder_60 candidate when validUntil is exactly 60 days out and nothing was sent yet", async () => {
    mockObligationFindMany.mockResolvedValue([obligation({ validUntil: daysFromNow(60) })]);
    const candidates = await findAlertCandidates(NOW);
    expect(candidates).toHaveLength(1);
    expect(candidates[0].alertType).toBe("reminder_60");
  });

  it("does not propose a reminder for a validUntil that isn't on a 60/30/7-day boundary", async () => {
    mockObligationFindMany.mockResolvedValue([obligation({ validUntil: daysFromNow(45) })]);
    const candidates = await findAlertCandidates(NOW);
    expect(candidates).toHaveLength(0);
  });
});

describe("findAlertCandidates — deduplication", () => {
  it("skips a reminder that was already sent for this obligation's current validUntil", async () => {
    const validUntil = daysFromNow(60);
    mockObligationFindMany.mockResolvedValue([obligation({ validUntil })]);
    mockAlertLogFindMany.mockResolvedValue([
      { obligationId: "obl_1", type: "reminder_60", validUntil, sentAt: NOW },
    ]);

    const candidates = await findAlertCandidates(NOW);
    expect(candidates).toHaveLength(0);
  });

  it("re-arms the same type after a renewal changes validUntil (a new cycle, not the same alert)", async () => {
    const oldValidUntil = new Date(Date.UTC(2026, 0, 1));
    const newValidUntil = daysFromNow(60);
    mockObligationFindMany.mockResolvedValue([obligation({ validUntil: newValidUntil })]);
    mockAlertLogFindMany.mockResolvedValue([
      { obligationId: "obl_1", type: "reminder_60", validUntil: oldValidUntil, sentAt: NOW },
    ]);

    const candidates = await findAlertCandidates(NOW);
    expect(candidates).toHaveLength(1);
    expect(candidates[0].alertType).toBe("reminder_60");
  });
});

describe("findAlertCandidates — overdue escalation", () => {
  it("sends 'overdue' the first time, with no prior AlertLog entry", async () => {
    mockObligationFindMany.mockResolvedValue([obligation({ validUntil: daysFromNow(-10) })]);
    const candidates = await findAlertCandidates(NOW);
    expect(candidates).toHaveLength(1);
    expect(candidates[0].alertType).toBe("overdue");
  });

  it("does not repeat before 7 days have passed since the last overdue alert", async () => {
    const validUntil = daysFromNow(-10);
    mockObligationFindMany.mockResolvedValue([obligation({ validUntil })]);
    mockAlertLogFindMany.mockResolvedValue([
      { obligationId: "obl_1", type: "overdue", validUntil, sentAt: daysFromNow(-3) },
    ]);

    const candidates = await findAlertCandidates(NOW);
    expect(candidates).toHaveLength(0);
  });

  it("sends 'overdue_repeat' once 7 or more days have passed since the last overdue alert", async () => {
    const validUntil = daysFromNow(-10);
    mockObligationFindMany.mockResolvedValue([obligation({ validUntil })]);
    mockAlertLogFindMany.mockResolvedValue([
      { obligationId: "obl_1", type: "overdue", validUntil, sentAt: daysFromNow(-8) },
    ]);

    const candidates = await findAlertCandidates(NOW);
    expect(candidates).toHaveLength(1);
    expect(candidates[0].alertType).toBe("overdue_repeat");
  });
});

describe("resolveRecipient — owner → tenant fallback → skip", () => {
  it("prefers the obligation owner's email when present", () => {
    expect(resolveRecipient({ ownerEmail: "owner@site.com", fallbackEmail: "fallback@site.com" })).toBe(
      "owner@site.com"
    );
  });

  it("falls back to the tenant's alertRecipient when there is no owner", () => {
    expect(resolveRecipient({ ownerEmail: null, fallbackEmail: "fallback@site.com" })).toBe(
      "fallback@site.com"
    );
  });

  it("returns null (never sends) when neither is set", () => {
    expect(resolveRecipient({ ownerEmail: null, fallbackEmail: null })).toBeNull();
  });
});
