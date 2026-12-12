import { describe, expect, it } from "vitest";
import { buildSeed } from "@/lib/sandbox/seed";
import {
  buildSandboxExport,
  eraseInSandbox,
  findInSandbox,
  isQueryError,
  normalizeSandboxQuery,
  sandboxCounts,
  sandboxSubjectRef,
  suggestedPeople,
} from "@/lib/sandbox/privacy";
import { looksMedical } from "@/lib/sandbox/documents";

const ro = () => buildSeed("ro");
const R = "Persoană anonimizată #abc123";

describe("sandbox privacy — finding", () => {
  it("validates like the product", () => {
    expect(normalizeSandboxQuery({})).toEqual({ key: "privacy.error.empty" });
    expect(normalizeSandboxQuery({ name: "Io" })).toEqual({ key: "privacy.error.nameTooShort", min: 3 });
    expect(normalizeSandboxQuery({ email: "nope" })).toEqual({ key: "team.error.email" });
    const q = normalizeSandboxQuery({ name: "  marius   ilie ", email: " Victor.Sandu@MetalicaVest.ro " });
    expect(isQueryError(q)).toBe(false);
    expect(q).toEqual({ name: "marius ilie", email: "victor.sandu@metalicavest.ro" });
  });

  it("finds a worker named in the register, without an account", () => {
    const m = findInSandbox(ro(), { name: "marius ilie", email: null });
    expect(m.account).toBeNull();
    expect(m.obligations.map((o) => [o.id, o.named, o.owned])).toEqual([["ob-07", true, false]]);
    expect(sandboxCounts(m).evidenceFiles).toBe(1);
  });

  it("finds a member by email: what they own, the audit they wrote, alerts sent to them", () => {
    const m = findInSandbox(ro(), { name: null, email: "victor.sandu@metalicavest.ro" });
    expect(m.account).toMatchObject({ memberId: "m-san", role: "MANAGER" });
    expect(m.obligations.every((o) => o.owned)).toBe(true);
    expect(m.obligations.length).toBeGreaterThan(0);
    expect(m.auditEntries.some((a) => a.byPerson)).toBe(true);
    expect(m.alerts.length).toBeGreaterThan(0);
  });

  it("an account is found by email only, like the product", () => {
    expect(findInSandbox(ro(), { name: "Victor Sandu", email: null }).account).toBeNull();
  });

  it("export has the product's shape and is marked as sandbox", () => {
    const m = findInSandbox(ro(), { name: null, email: "victor.sandu@metalicavest.ro" });
    const out = buildSandboxExport(m, "Metalica Vest SRL", new Date("2026-12-12T00:00:00Z"));
    expect(out).toMatchObject({ format: "GED personal data export", controller: "Metalica Vest SRL", sandbox: true });
    expect(out.obligations[0].relation).toContain("owner");
  });

  it("suggests a named worker and a team member", () => {
    const state = ro();
    const self = state.members.find((m) => m.role === state.role)!.id;
    const people = suggestedPeople(state, self);
    expect(people[0]).toEqual({ name: "Marius Ilie" });
    expect(people[1].email).toMatch(/@metalicavest\.ro$/);
    expect(suggestedPeople(buildSeed("de"), "m-weber")[0]).toEqual({ name: "Markus Lehmann" });
  });

  it("reference is short and stable", () => {
    const q = { name: "Marius Ilie", email: null };
    expect(sandboxSubjectRef(q)).toMatch(/^[0-9a-f]{6}$/);
    expect(sandboxSubjectRef(q)).toBe(sandboxSubjectRef({ name: "marius ilie", email: null }));
  });
});

describe("sandbox privacy — erasure", () => {
  it("anonymises a named worker; files only on request", () => {
    const state = ro();
    const out = eraseInSandbox(state, { name: "marius ilie", email: null }, { deleteEvidenceFiles: false, replacement: R, selfMemberId: "m-pop" });
    if ("error" in out) throw new Error("unexpected");
    const o = out.state.obligations.find((x) => x.id === "ob-07")!;
    expect(o.subjectLabel).toBe(R);
    expect(o.evidence).toHaveLength(1);
    expect(out.result.obligationsAnonymised).toBe(1);
    expect(JSON.stringify(out.state)).not.toMatch(/marius ilie/i);

    const withFiles = eraseInSandbox(state, { name: "marius ilie", email: null }, { deleteEvidenceFiles: true, replacement: R, selfMemberId: "m-pop" });
    if ("error" in withFiles) throw new Error("unexpected");
    expect(withFiles.state.obligations.find((x) => x.id === "ob-07")!.evidence).toHaveLength(0);
    expect(withFiles.result.filesDeleted).toBe(1);
  });

  it("removes a member and every trace of their name and email", () => {
    const state = ro();
    const out = eraseInSandbox(state, { name: null, email: "victor.sandu@metalicavest.ro" }, { deleteEvidenceFiles: false, replacement: R, selfMemberId: "m-pop" });
    if ("error" in out) throw new Error("unexpected");
    expect(out.state.members.some((m) => m.id === "m-san")).toBe(false);
    expect(out.state.obligations.some((o) => o.ownerId === "m-san")).toBe(false);
    expect(out.result.membershipRemoved).toBe(true);
    const json = JSON.stringify(out.state);
    expect(json).not.toMatch(/victor\.sandu@/i);
    expect(json).not.toMatch(/Victor Sandu/);
    expect(json).not.toContain('"assignedTo":"m-san"');
  });

  it("clears the fallback recipient when it is the person", () => {
    const state = ro();
    const out = eraseInSandbox(state, { name: null, email: state.tenant.alertRecipient }, { deleteEvidenceFiles: false, replacement: R, selfMemberId: "m-pop" });
    if ("error" in out) throw new Error("unexpected");
    expect(out.state.tenant.alertRecipient).toBe("");
  });

  it("refuses to erase yourself", () => {
    expect(eraseInSandbox(ro(), { name: null, email: "andrei.pop@metalicavest.ro" }, { deleteEvidenceFiles: false, replacement: R, selfMemberId: "m-pop" })).toEqual({ error: "self" });
  });
});

describe("sandbox health-data rule", () => {
  it("recognises medical files by name in RO, DE and EN", () => {
    for (const f of ["fisa-aptitudine-2026.pdf", "Fișă sănătate.jpg", "Tauglichkeitsbescheinigung.pdf", "arbeitsmedizinische-vorsorge.pdf", "medical-certificate.pdf"]) {
      expect(looksMedical(f), f).toBe(true);
    }
    for (const f of ["fisa-instruire-sudura-2025-05.pdf", "proces-verbal-iscir-PR-02.pdf", "Prüfbericht-BK-02.pdf", "IMG_2031.jpg"]) {
      expect(looksMedical(f), f).toBe(false);
    }
  });
});
