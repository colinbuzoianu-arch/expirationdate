// Integration tests for the real lib/catalogue/obligations-ro.ts content —
// these catch a broken trigger predicate before it reaches a customer.
import { describe, it, expect } from "vitest";
import { matchCatalogue } from "@/lib/catalogue/matcher";
import { OBLIGATIONS_RO } from "@/lib/catalogue/obligations-ro";
import type { IntakeAnswers } from "@/lib/catalogue/types";

function answers(overrides: Partial<IntakeAnswers>): IntakeAnswers {
  return {
    country: "RO",
    industry: "office_admin",
    headcount: 5,
    sites: 1,
    has_lifting_equipment: false,
    lifting_types: [],
    has_pressure_vessels: false,
    has_chemicals: false,
    has_work_at_height: false,
    has_electrical_installations: false,
    ...overrides,
  };
}

describe("RO catalogue — small office (5 people, office admin, electrical only)", () => {
  const result = matchCatalogue(
    answers({ headcount: 5, industry: "office_admin", has_electrical_installations: true }),
    OBLIGATIONS_RO
  );
  const ids = result.map((r) => r.catalogueId);

  it("produces exactly the universal + electrical obligations — never zero", () => {
    expect(result.length).toBe(15);
  });

  it("includes every universal (always: true) entry", () => {
    for (const id of ["RO-001", "RO-002", "RO-003", "RO-005", "RO-006", "RO-007", "RO-008", "RO-009", "RO-010", "RO-011", "RO-030", "RO-080"]) {
      expect(ids).toContain(id);
    }
  });

  it("includes the electrical checks since has_electrical_installations is true", () => {
    expect(ids).toEqual(expect.arrayContaining(["RO-020", "RO-021", "RO-022"]));
  });

  it("excludes headcount-gated and equipment-gated entries", () => {
    for (const id of ["RO-004", "RO-031", "RO-032", "RO-040", "RO-041", "RO-042", "RO-043", "RO-050", "RO-051", "RO-060", "RO-061", "RO-070", "RO-071", "RO-072", "RO-081", "RO-090", "RO-091", "RO-100", "RO-101"]) {
      expect(ids).not.toContain(id);
    }
  });

  it("every proposal has a non-empty legal basis and a valid type", () => {
    for (const r of result) {
      expect(r.legalBasis.length).toBeGreaterThan(0);
      expect(r.type).toBeTruthy();
    }
  });
});

describe("RO catalogue — medium metal manufacturer with ISCIR (80 people)", () => {
  const result = matchCatalogue(
    answers({
      industry: "manufacturing_metal",
      headcount: 80,
      has_lifting_equipment: true,
      lifting_types: ["overhead_crane", "forklift"],
      has_chemicals: true,
      has_work_at_height: true,
      has_electrical_installations: true,
    }),
    OBLIGATIONS_RO
  );
  const ids = result.map((r) => r.catalogueId);

  it("produces 35 ± 3 obligations", () => {
    expect(result.length).toBeGreaterThanOrEqual(32);
    expect(result.length).toBeLessThanOrEqual(38);
  });

  it("fires the high-risk quarterly training for manufacturing_metal", () => {
    expect(ids).toContain("RO-004");
  });

  it("fires the hydrant check and the fire-safety authorization (headcount >= 50 and industry match)", () => {
    expect(ids).toContain("RO-031");
    expect(ids).toContain("RO-032");
  });

  it("fires the crane/forklift operator authorization (RO-042)", () => {
    expect(ids).toContain("RO-042");
  });

  it("expands RO-040 into one row per lifting type, with Romanian labels substituted", () => {
    const crane = result.find((r) => r.catalogueId === "RO-040" && r.title.includes("pod rulant"));
    const forklift = result.find((r) => r.catalogueId === "RO-040" && r.title.includes("stivuitor"));
    expect(crane).toBeDefined();
    expect(forklift).toBeDefined();
    expect(crane?.title).not.toMatch(/overhead_crane|forklift/);
    expect(result.filter((r) => r.catalogueId === "RO-040")).toHaveLength(2);
  });

  it("excludes pressure-vessel entries (not selected)", () => {
    expect(ids).not.toContain("RO-050");
    expect(ids).not.toContain("RO-051");
  });

  it("fires the ISO audit and supplier-certificate entries (headcount >= 50 / >= 20)", () => {
    expect(ids).toContain("RO-090");
    expect(ids).toContain("RO-091");
    expect(ids).toContain("RO-100");
    expect(ids).toContain("RO-101");
  });
});

describe("RO catalogue — large chemical plant, everything applies (300 people)", () => {
  const result = matchCatalogue(
    answers({
      industry: "manufacturing_chemical",
      headcount: 300,
      sites: 3,
      has_lifting_equipment: true,
      lifting_types: ["overhead_crane", "forklift", "gantry_crane"],
      has_pressure_vessels: true,
      has_chemicals: true,
      has_work_at_height: true,
      has_electrical_installations: true,
    }),
    OBLIGATIONS_RO
  );
  const ids = result.map((r) => r.catalogueId);

  it("fires every non-expanding catalogue entry plus a 3-way expansion of RO-040", () => {
    // 34 catalogue entries total; every one fires in this scenario, and
    // RO-040 (one entry) expands into 3 rows for 3 selected lifting types —
    // so total output rows = 33 non-expanding + 3 expanded = 36.
    expect(result.length).toBe(36);
  });

  it("includes RO-050/RO-051 (pressure vessels selected)", () => {
    expect(ids).toContain("RO-050");
    expect(ids).toContain("RO-051");
  });

  it("expands RO-040 exactly 3 times, one per selected lifting type", () => {
    expect(result.filter((r) => r.catalogueId === "RO-040")).toHaveLength(3);
  });

  it("every single catalogue entry id appears at least once", () => {
    const uniqueIds = new Set(ids);
    for (const entry of OBLIGATIONS_RO) {
      expect(uniqueIds.has(entry.id)).toBe(true);
    }
  });
});

describe("RO catalogue — country isolation", () => {
  it("returns nothing for country DE against the RO catalogue", () => {
    const result = matchCatalogue(answers({ country: "DE" }), OBLIGATIONS_RO);
    expect(result).toEqual([]);
  });
});
