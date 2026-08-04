import { describe, it, expect } from "vitest";
import { matchCatalogue } from "@/lib/catalogue/matcher";
import type { CatalogueEntry, IntakeAnswers } from "@/lib/catalogue/types";

// A small synthetic catalogue, isolated from the real content — these tests
// prove the matcher's mechanics (filtering, triggers, expansion), not the
// RO/DE catalogue's legal accuracy (see matcher-ro.test.ts / matcher-de.test.ts).
const catalogue: CatalogueEntry[] = [
  {
    id: "TEST-RO-ALWAYS",
    country: "RO",
    type: "TRAINING",
    subjectType: "PERSON",
    title: "Always applies",
    subjectLabel: "Everyone",
    legalBasis: "Test Law art. 1",
    recurrence: "P1Y",
    triggers: { always: true },
  },
  {
    id: "TEST-RO-HEADCOUNT",
    country: "RO",
    type: "ISO_AUDIT",
    subjectType: "SITE",
    title: "Large site only",
    subjectLabel: "Site",
    legalBasis: "Test Law art. 2",
    recurrence: "P1Y",
    triggers: { field: "headcount", gte: 50 },
  },
  {
    id: "TEST-RO-LIFTING",
    country: "RO",
    type: "ISCIR",
    subjectType: "ASSET",
    title: "Inspection — {lifting_type}",
    subjectLabel: "{lifting_type}",
    legalBasis: "Test Law art. 3",
    recurrence: "P2Y",
    triggers: { field: "has_lifting_equipment", equals: true },
    expansion: "per_lifting_type",
  },
  {
    id: "TEST-DE-ALWAYS",
    country: "DE",
    type: "TRAINING",
    subjectType: "PERSON",
    title: "Always applies (DE)",
    subjectLabel: "Everyone",
    legalBasis: "Testgesetz § 1",
    recurrence: "P1Y",
    triggers: { always: true },
  },
];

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

describe("matchCatalogue — country filter", () => {
  it("only returns entries for the caller's country", () => {
    const result = matchCatalogue(answers({ country: "RO" }), catalogue);
    expect(result.every((r) => !r.catalogueId.startsWith("TEST-DE"))).toBe(true);
  });

  it("returns nothing for a country with no catalogue entries", () => {
    const result = matchCatalogue(answers({ country: "AT" }), catalogue);
    expect(result).toEqual([]);
  });
});

describe("matchCatalogue — triggers", () => {
  it("always-true entries fire regardless of answers", () => {
    const result = matchCatalogue(answers({ country: "RO" }), catalogue);
    expect(result.some((r) => r.catalogueId === "TEST-RO-ALWAYS")).toBe(true);
  });

  it("a conditional entry only fires when its predicate matches", () => {
    const small = matchCatalogue(answers({ country: "RO", headcount: 5 }), catalogue);
    expect(small.some((r) => r.catalogueId === "TEST-RO-HEADCOUNT")).toBe(false);

    const large = matchCatalogue(answers({ country: "RO", headcount: 80 }), catalogue);
    expect(large.some((r) => r.catalogueId === "TEST-RO-HEADCOUNT")).toBe(true);
  });
});

describe("matchCatalogue — expansion", () => {
  it("produces zero rows for an expandable entry when the trigger doesn't fire", () => {
    const result = matchCatalogue(
      answers({ country: "RO", has_lifting_equipment: false, lifting_types: [] }),
      catalogue
    );
    expect(result.filter((r) => r.catalogueId === "TEST-RO-LIFTING")).toHaveLength(0);
  });

  it("produces exactly one proposal per selected lifting type", () => {
    const result = matchCatalogue(
      answers({
        country: "RO",
        has_lifting_equipment: true,
        lifting_types: ["overhead_crane", "forklift", "hoist"],
      }),
      catalogue
    );
    const expanded = result.filter((r) => r.catalogueId === "TEST-RO-LIFTING");
    expect(expanded).toHaveLength(3);
  });

  it("substitutes the human label into both title and subjectLabel", () => {
    const result = matchCatalogue(
      answers({ country: "RO", has_lifting_equipment: true, lifting_types: ["forklift"] }),
      catalogue
    );
    const row = result.find((r) => r.catalogueId === "TEST-RO-LIFTING");
    expect(row?.title).toBe("Inspection — stivuitor");
    expect(row?.subjectLabel).toBe("stivuitor");
    expect(row?.title).not.toContain("forklift");
  });

  it("uses German labels for a DE-tagged entry, not the raw intake value", () => {
    const deCatalogue: CatalogueEntry[] = [
      { ...catalogue[2], id: "TEST-DE-LIFTING", country: "DE" },
    ];
    const result = matchCatalogue(
      answers({ country: "DE", has_lifting_equipment: true, lifting_types: ["forklift"] }),
      deCatalogue
    );
    expect(result[0].title).toBe("Inspection — Gabelstapler");
  });
});

describe("matchCatalogue — determinism", () => {
  it("is a pure function: same inputs produce the same output", () => {
    const a = matchCatalogue(answers({ country: "RO", headcount: 80 }), catalogue);
    const b = matchCatalogue(answers({ country: "RO", headcount: 80 }), catalogue);
    expect(a).toEqual(b);
  });

  it("every proposal traces back to a real catalogue entry id", () => {
    const result = matchCatalogue(answers({ country: "RO", headcount: 80 }), catalogue);
    const ids = new Set(catalogue.map((c) => c.id));
    expect(result.every((r) => ids.has(r.catalogueId))).toBe(true);
  });
});
