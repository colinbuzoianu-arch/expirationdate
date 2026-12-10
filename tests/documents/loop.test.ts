import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { createFakeDb } from "../support/fakeDb";
import type { Ctx } from "@/lib/auth/ctx";
import type { Permission } from "@/lib/auth/rbac";
import { DemoReadOnlyError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { mutate } from "@/lib/data";
import { saveGeneratedDocument } from "@/lib/data/documents";

// Same technique as tests/tenant-isolation.test.ts: lib/db.ts exports a live
// singleton, so overwriting its methods here routes every lib/data call
// (including the real mutate() transaction) through the in-memory store.
const fake = createFakeDb();
Object.assign(db, fake.client);

const ctxAdmin: Ctx = { userId: "userA", tenantId: "tenantA", role: "ADMIN", isDemo: false, expiringSoonDays: 60, locale: "en", tenantName: "A Co", alertsEnabled: true, userName: null, userEmail: "a@example.com" };
const ctxViewer: Ctx = { ...ctxAdmin, role: "VIEWER" };
// The real demo membership is always VIEWER (see prisma/seed-shared.ts) —
// modelled that way here too, so a passing test proves the demo exception
// works despite the role, not because this ctx happens to carry ADMIN.
const ctxDemo: Ctx = { ...ctxAdmin, role: "VIEWER", isDemo: true };
const ctxOtherTenant: Ctx = { ...ctxAdmin, tenantId: "tenantB" };

function seed() {
  for (const key of Object.keys(fake.store) as (keyof typeof fake.store)[]) {
    fake.store[key].length = 0;
  }

  fake.store.tenant.push(
    { id: "tenantA", name: "A Co", slug: "a-co", country: "RO", expiringSoonDays: 60, isDemo: false, createdAt: new Date() },
    { id: "tenantB", name: "B Co", slug: "b-co", country: "RO", expiringSoonDays: 60, isDemo: false, createdAt: new Date() }
  );

  fake.store.obligation.push({
    id: "sourceObligation",
    tenantId: "tenantA",
    siteId: null,
    area: "Hall B",
    type: "FIRE_SAFETY",
    subjectType: "ASSET",
    subjectLabel: "Extinguisher — Hall B",
    title: "Verificare stingătoare",
    issuedOn: null,
    validFrom: null,
    validUntil: new Date("2027-01-01T00:00:00Z"),
    recurrence: "P1Y",
    ownerId: null,
    catalogueId: "RO-012",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

beforeEach(seed);

const baseInput = {
  obligationId: "sourceObligation",
  documentType: "instructiune_proprie_ssm",
  country: "RO" as const,
  title: "Instrucțiune proprie SSM — Verificare stingătoare",
  content: "# PROIECT — PENTRU VERIFICARE ȘI APROBARE\n\n...",
  legalBasis: "Legea 307/2006 art. 12",
  reviewDate: new Date("2027-01-01T00:00:00Z"),
  reviewRecurrence: "P1Y",
};

describe("saveGeneratedDocument — the loop", () => {
  it("creates a review Obligation with the template's recurrence and the generated reviewDate as validUntil", async () => {
    const result = await saveGeneratedDocument(ctxAdmin, baseInput);

    expect(result.reviewObligation.type).toBe("CUSTOM");
    expect(result.reviewObligation.subjectType).toBe("DOCUMENT");
    expect(result.reviewObligation.recurrence).toBe("P1Y");
    expect(result.reviewObligation.validUntil.getTime()).toBe(baseInput.reviewDate.getTime());
    expect(result.reviewObligation.catalogueId).toBeNull();
    expect(result.reviewObligation.area).toBe("Hall B"); // inherited from the source obligation
  });

  it("titles the review obligation in Romanian for an RO document, German for a DE document", async () => {
    const ro = await saveGeneratedDocument(ctxAdmin, baseInput);
    expect(ro.reviewObligation.title).toBe(`Revizuire: ${baseInput.title}`);

    seed();
    const de = await saveGeneratedDocument(ctxAdmin, { ...baseInput, country: "DE" });
    expect(de.reviewObligation.title).toBe(`Überprüfung: ${baseInput.title}`);
  });

  it("links the GeneratedDocument row to the review obligation it created", async () => {
    const result = await saveGeneratedDocument(ctxAdmin, baseInput);
    expect(result.document.reviewObligationId).toBe(result.reviewObligation.id);
    expect(result.document.obligationId).toBe("sourceObligation");
    expect(result.document.content).toBe(baseInput.content);
  });

  it("appears in the tenant's register: the new review obligation is a real Obligation row", async () => {
    const result = await saveGeneratedDocument(ctxAdmin, baseInput);
    const stored = fake.store.obligation.find((o) => o.id === result.reviewObligation.id);
    expect(stored).toBeDefined();
    expect(stored?.tenantId).toBe("tenantA");
  });

  it("writes an audit entry on the source obligation and one on the review obligation, both marked source: generated", async () => {
    const result = await saveGeneratedDocument(ctxAdmin, baseInput);

    const sourceEntry = fake.store.auditLog.find(
      (e) => e.entityId === "sourceObligation" && e.action === "document.generated"
    );
    expect(sourceEntry).toBeDefined();
    expect(sourceEntry?.after.source).toBe("generated");

    const reviewEntry = fake.store.auditLog.find((e) => e.entityId === result.reviewObligation.id);
    expect(reviewEntry).toBeDefined();
    expect(reviewEntry?.after.source).toBe("generated");
  });

  it("succeeds for a demo tenant — the one deliberate exception to the read-only demo guarantee", async () => {
    const result = await saveGeneratedDocument(ctxDemo, baseInput);
    expect(result.document.id).toBeDefined();
    expect(result.reviewObligation.tenantId).toBe("tenantA");
    // Works despite VIEWER — the permission check itself is skipped for the
    // demo+allowDemo path in mutate(), not granted via the role.
    expect(ctxDemo.role).toBe("VIEWER");
  });

  it("rejects for a real (non-demo) VIEWER (no obligation.create permission)", async () => {
    await expect(saveGeneratedDocument(ctxViewer, baseInput)).rejects.toThrow(ForbiddenError);
  });

  it("rejects with NotFoundError for an obligation belonging to another tenant, rather than leaking its existence", async () => {
    await expect(saveGeneratedDocument(ctxOtherTenant, baseInput)).rejects.toThrow(NotFoundError);
  });

  it("rolls back both writes together if the transaction fails partway — never a document without its review obligation", async () => {
    await expect(
      saveGeneratedDocument(ctxAdmin, { ...baseInput, obligationId: "does-not-exist" })
    ).rejects.toThrow(NotFoundError);

    expect(fake.store.generatedDocument).toHaveLength(0);
    expect(fake.store.obligation).toHaveLength(1); // only the seeded source obligation
  });
});

describe("mutate() — the demo bypass is opt-in per call site, not a blanket relaxation", () => {
  it("still rejects a demo Ctx for any write that doesn't explicitly pass allowDemo", async () => {
    await expect(
      mutate(
        ctxDemo,
        "obligation.create" as Permission,
        async (tx) =>
          tx.obligation.create({
            data: {
              tenantId: "tenantA",
              type: "CUSTOM",
              subjectType: "DOCUMENT",
              subjectLabel: "irrelevant",
              title: "irrelevant",
              validUntil: new Date(),
            },
          }),
        { action: "obligation.created", entity: "Obligation", entityId: "irrelevant" }
      )
    ).rejects.toThrow(DemoReadOnlyError);
  });
});
