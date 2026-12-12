import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/auth/ctx";

const tx = {
  obligation: { updateMany: vi.fn() },
  evidence: { deleteMany: vi.fn() },
  generatedDocument: { findFirst: vi.fn(), update: vi.fn() },
  $executeRaw: vi.fn(),
  alertLog: { updateMany: vi.fn() },
  tenant: { update: vi.fn() },
  membership: { delete: vi.fn() },
  auditLog: { create: vi.fn() },
};
const db = {
  $transaction: (fn: (t: typeof tx) => unknown) => fn(tx),
  user: { findUnique: vi.fn() },
  membership: { findUnique: vi.fn(), count: vi.fn() },
  obligation: { findMany: vi.fn() },
  generatedDocument: { findMany: vi.fn() },
  $queryRaw: vi.fn(),
  alertLog: { findMany: vi.fn() },
  tenant: { findUnique: vi.fn() },
  auditLog: { create: vi.fn() },
};
vi.mock("@/lib/db", () => ({ db }));

const privacy = await import("@/lib/data/privacy");
const { ValidationError, ForbiddenError, DemoReadOnlyError } = await import("@/lib/errors");
const { createTranslator } = await import("@/lib/i18n");

const ctx = {
  userId: "admin", tenantId: "tA", role: "ADMIN", isDemo: false, expiringSoonDays: 60,
  locale: "ro", tenantName: "Metalica Vest SRL", alertsEnabled: true, userName: "Elena", userEmail: "elena@mv.ro",
} as Ctx;
const t = createTranslator("ro");

function seedGabriel({ otherTenants = 0 } = {}) {
  db.user.findUnique.mockResolvedValue({ id: "u-gab", email: "gabriel.toma@mv.ro", name: "Gabriel Toma" });
  db.membership.findUnique.mockResolvedValue({ role: "MANAGER" });
  db.membership.count.mockResolvedValue(otherTenants);
  db.obligation.findMany.mockResolvedValue([
    { id: "o1", title: "Autorizare stivuitorist — Gabriel Toma", subjectLabel: "Gabriel Toma", type: "AUTHORIZATION", validUntil: new Date("2027-01-27"), ownerId: "u-el",
      evidence: [{ id: "e1", fileName: "autorizare.pdf", storagePath: "tenants/tA/obligations/o1/a.pdf", sha256: "x", uploadedAt: new Date() }] },
    { id: "o2", title: "Verificare PRAM", subjectLabel: "Hala 1", type: "ELECTRICAL", validUntil: new Date("2026-12-05"), ownerId: "u-gab", evidence: [] },
  ]);
  db.generatedDocument.findMany.mockResolvedValue([{ id: "d1", title: "Decizie — Gabriel Toma", documentType: "X", createdAt: new Date(), obligationId: "o1" }]);
  db.$queryRaw.mockResolvedValue([{ id: "a1", action: "obligation.created", entity: "Obligation", entityId: "o1", createdAt: new Date(), before: null, after: {}, actorId: null }]);
  db.alertLog.findMany.mockResolvedValue([{ id: "al1", type: "reminder_30", sentTo: "gabriel.toma@mv.ro", sentAt: new Date(), obligationId: "o2" }]);
  db.tenant.findUnique.mockResolvedValue({ alertRecipient: "Gabriel.Toma@mv.ro" });
  tx.generatedDocument.findFirst.mockResolvedValue({ id: "d1", title: "Decizie — Gabriel Toma", content: "Se numește GABRIEL TOMA (gabriel.toma@mv.ro)." });
  tx.$executeRaw.mockResolvedValue(1);
  tx.alertLog.updateMany.mockResolvedValue({ count: 1 });
  tx.obligation.updateMany.mockResolvedValue({ count: 1 });
}

beforeEach(() => {
  for (const g of [tx, db]) for (const v of Object.values(g)) if (typeof v === "object") for (const fn of Object.values(v)) (fn as ReturnType<typeof vi.fn>).mockReset?.();
  tx.$executeRaw.mockReset(); db.$queryRaw.mockReset();
});

describe("finding a person", () => {
  it("needs a name or an email, a real email, and at least three letters of a name", () => {
    expect(() => privacy.normalizeQuery({}, t)).toThrow(ValidationError);
    expect(() => privacy.normalizeQuery({ name: "Io" }, t)).toThrow("cel puțin 3");
    expect(() => privacy.normalizeQuery({ email: "not-an-email" }, t)).toThrow(ValidationError);
    expect(privacy.normalizeQuery({ name: "  Gabriel   Toma ", email: " Gabriel.Toma@MV.ro " }, t)).toEqual({
      name: "Gabriel Toma",
      email: "gabriel.toma@mv.ro",
    });
  });

  it("is for admins only", async () => {
    await expect(privacy.findPersonalData({ ...ctx, role: "MANAGER" }, { name: "Gabriel Toma" })).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("finds what they own and where they are named, and says how", async () => {
    seedGabriel();
    const m = await privacy.findPersonalData(ctx, { name: "Gabriel Toma", email: "gabriel.toma@mv.ro" });
    expect(m.account).toMatchObject({ userId: "u-gab", role: "MANAGER", otherTenants: 0 });
    expect(m.obligations.map((o) => [o.id, o.owned, o.named])).toEqual([["o1", false, true], ["o2", true, false]]);
    expect(m.isFallbackRecipient).toBe(true);
    expect(privacy.exportCounts(m)).toEqual({ account: 1, obligations: 2, evidenceFiles: 1, documents: 1, auditEntries: 1, alerts: 1 });
  });
});

describe("the export", () => {
  it("is a self-describing document naming the controller and the processor", async () => {
    seedGabriel();
    const m = await privacy.findPersonalData(ctx, { name: "Gabriel Toma", email: "gabriel.toma@mv.ro" });
    const out = privacy.buildExport(m, "Metalica Vest SRL", new Date("2026-12-12T08:00:00Z"));
    expect(out).toMatchObject({ format: "GED personal data export", controller: "Metalica Vest SRL", isFallbackAlertRecipient: true });
    expect(out.obligations[0]).toMatchObject({ title: "Autorizare stivuitorist — Gabriel Toma", relation: ["named"], validUntil: "2027-01-27" });
    expect(out.obligations[1].relation).toEqual(["owner"]);
  });

  it("is recorded without naming the person", async () => {
    seedGabriel();
    const m = await privacy.findPersonalData(ctx, { name: "Gabriel Toma" });
    await privacy.recordExport(ctx, m);
    const data = db.auditLog.create.mock.calls[0][0].data;
    expect(data.action).toBe("gdpr.export");
    expect(JSON.stringify(data)).not.toMatch(/gabriel|toma/i);
    expect(data.entityId).toBe(privacy.subjectRef({ name: "Gabriel Toma", email: null }));
  });
});

describe("erasure", () => {
  const replacement = "Persoană anonimizată #abc123";

  it("anonymises names, unassigns, scrubs alerts and the fallback recipient, and removes access", async () => {
    seedGabriel();
    const r = await privacy.erasePersonalData(ctx, { name: "Gabriel Toma", email: "gabriel.toma@mv.ro" }, { deleteEvidenceFiles: false, replacement });

    expect(tx.obligation.updateMany).toHaveBeenCalledWith({
      where: { id: "o1", tenantId: "tA" },
      data: { title: `Autorizare stivuitorist — ${replacement}`, subjectLabel: replacement },
    });
    expect(tx.obligation.updateMany).toHaveBeenCalledWith({ where: { id: "o2", tenantId: "tA" }, data: { ownerId: null } });
    expect(tx.generatedDocument.update).toHaveBeenCalledWith({
      where: { id: "d1" },
      data: { title: `Decizie — ${replacement}`, content: `Se numește ${replacement} (${replacement}).` },
    });
    expect(tx.alertLog.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { sentTo: replacement } }));
    expect(tx.tenant.update).toHaveBeenCalledWith({ where: { id: "tA" }, data: { alertRecipient: null } });
    expect(tx.membership.delete).toHaveBeenCalled();
    expect(tx.evidence.deleteMany).not.toHaveBeenCalled();
    expect(r).toMatchObject({ obligationsAnonymised: 1, obligationsUnassigned: 1, documentsAnonymised: 1, membershipRemoved: true, deleteAccountId: "u-gab", storagePaths: [] });

    const audit = tx.auditLog.create.mock.calls.at(-1)![0].data;
    expect(audit.action).toBe("gdpr.erasure");
    expect(JSON.stringify(audit)).not.toMatch(/gabriel|toma/i);
  });

  it("deletes the evidence files of naming obligations only when asked", async () => {
    seedGabriel();
    const r = await privacy.erasePersonalData(ctx, { name: "Gabriel Toma" }, { deleteEvidenceFiles: true, replacement });
    expect(tx.evidence.deleteMany).toHaveBeenCalledWith({ where: { obligationId: "o1", obligation: { tenantId: "tA" } } });
    expect(r.storagePaths).toEqual(["tenants/tA/obligations/o1/a.pdf"]);
  });

  it("keeps the login of someone another organisation still has", async () => {
    seedGabriel({ otherTenants: 2 });
    const r = await privacy.erasePersonalData(ctx, { email: "gabriel.toma@mv.ro" }, { deleteEvidenceFiles: false, replacement });
    expect(r.membershipRemoved).toBe(true);
    expect(r.deleteAccountId).toBeNull();
  });

  it("refuses to erase yourself, and refuses on the demo", async () => {
    seedGabriel();
    db.user.findUnique.mockResolvedValue({ id: "admin", email: "elena@mv.ro", name: "Elena" });
    await expect(privacy.erasePersonalData(ctx, { email: "elena@mv.ro" }, { deleteEvidenceFiles: false, replacement })).rejects.toBeInstanceOf(ValidationError);
    seedGabriel();
    await expect(privacy.erasePersonalData({ ...ctx, isDemo: true }, { name: "Gabriel Toma" }, { deleteEvidenceFiles: false, replacement })).rejects.toBeInstanceOf(DemoReadOnlyError);
  });
});

describe("scrub", () => {
  it("replaces every occurrence in any case, and treats the name literally", () => {
    expect(privacy.scrub("GABRIEL TOMA și gabriel toma", { name: "Gabriel Toma", email: null }, "X")).toBe("X și X");
    expect(privacy.scrub("Lot (B) + Ana.Maria; Lot B Ana-Maria", { name: "Lot (B) + Ana.Maria", email: null }, "X")).toBe("X; Lot B Ana-Maria");
  });
});
