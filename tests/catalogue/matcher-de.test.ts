// Integration tests for the real lib/catalogue/obligations-de.ts content —
// the four scenarios from the Phase 2 DE addendum, §5.
import { describe, it, expect } from "vitest";
import { matchCatalogue } from "@/lib/catalogue/matcher";
import { OBLIGATIONS_DE } from "@/lib/catalogue/obligations-de";
import { OBLIGATIONS_RO } from "@/lib/catalogue/obligations-ro";
import type { IntakeAnswers } from "@/lib/catalogue/types";

function answers(overrides: Partial<IntakeAnswers>): IntakeAnswers {
  return {
    country: "DE",
    industry: "office_admin",
    headcount: 12,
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

describe("Scenario A — small office, 12 people, DE, electrical only", () => {
  const result = matchCatalogue(
    answers({ industry: "office_admin", headcount: 12, has_electrical_installations: true }),
    OBLIGATIONS_DE
  );
  const ids = result.map((r) => r.catalogueId);

  it("produces ~17 obligations (all universal + DE-020 + DE-022)", () => {
    expect(result.length).toBe(17);
  });

  it("does not include DE-021 (manufacturing/construction cycle)", () => {
    expect(ids).not.toContain("DE-021");
  });

  it("does not include any lifting, chemicals, or height entries", () => {
    for (const id of ["DE-040", "DE-041", "DE-042", "DE-060", "DE-061", "DE-062", "DE-063", "DE-070", "DE-071"]) {
      expect(ids).not.toContain(id);
    }
  });

  it("DE-022 has recurrence P2Y, not P6M", () => {
    const entry = result.find((r) => r.catalogueId === "DE-022");
    expect(entry?.recurrence).toBe("P2Y");
  });
});

describe("Scenario B — metal manufacturer, 80 people, DE, crane+forklift, chemicals, electrical, work at height", () => {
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
    OBLIGATIONS_DE
  );
  const ids = result.map((r) => r.catalogueId);

  it("produces ~30 obligations", () => {
    expect(result.length).toBe(30);
  });

  it("includes DE-021 (6-month manufacturing cycle), not DE-022", () => {
    expect(ids).toContain("DE-021");
    expect(ids).not.toContain("DE-022");
    const entry = result.find((r) => r.catalogueId === "DE-021");
    expect(entry?.recurrence).toBe("P6M");
  });

  it("expands DE-040 into Brückenkran and Gabelstapler, with German labels substituted", () => {
    const expanded = result.filter((r) => r.catalogueId === "DE-040");
    expect(expanded).toHaveLength(2);
    expect(expanded.map((r) => r.title)).toEqual(
      expect.arrayContaining([
        "Wiederkehrende Prüfung — Brückenkran",
        "Wiederkehrende Prüfung — Gabelstapler",
      ])
    );
    expect(expanded.some((r) => r.title.includes("overhead_crane") || r.title.includes("forklift"))).toBe(
      false
    );
  });

  it("includes DE-042, DE-060 through DE-063, DE-070/071, DE-030/031/032", () => {
    for (const id of ["DE-042", "DE-060", "DE-061", "DE-062", "DE-063", "DE-070", "DE-071", "DE-030", "DE-031", "DE-032"]) {
      expect(ids).toContain(id);
    }
  });
});

describe("Scenario C — Scenario B's answers, but country RO, matched against the DE catalogue", () => {
  it("returns zero DE entries — the country filter blocks all of them", () => {
    const result = matchCatalogue(
      answers({
        country: "RO",
        industry: "manufacturing_metal",
        headcount: 80,
        has_lifting_equipment: true,
        lifting_types: ["overhead_crane", "forklift"],
        has_chemicals: true,
        has_work_at_height: true,
        has_electrical_installations: true,
      }),
      OBLIGATIONS_DE
    );
    expect(result).toEqual([]);
  });

  it("the same RO answers against the RO catalogue return only RO entries", () => {
    const result = matchCatalogue(
      answers({
        country: "RO",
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
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((r) => r.catalogueId.startsWith("RO-"))).toBe(true);
  });
});

describe("Scenario D — country AT", () => {
  it("returns zero entries against the DE catalogue, no error", () => {
    expect(() => matchCatalogue(answers({ country: "AT" }), OBLIGATIONS_DE)).not.toThrow();
    expect(matchCatalogue(answers({ country: "AT" }), OBLIGATIONS_DE)).toEqual([]);
  });

  it("returns zero entries against the RO catalogue too, no error", () => {
    expect(() => matchCatalogue(answers({ country: "AT" }), OBLIGATIONS_RO)).not.toThrow();
    expect(matchCatalogue(answers({ country: "AT" }), OBLIGATIONS_RO)).toEqual([]);
  });
});

describe("DE catalogue content — never leaks Romanian references", () => {
  it("no DE entry cites a Romanian legal source", () => {
    const romanianMarkers = /HG \d|Legea \d|PT [A-Z]|I7\/2011|OMAI/;
    for (const entry of OBLIGATIONS_DE) {
      expect(entry.legalBasis).not.toMatch(romanianMarkers);
    }
  });

  it("no RO entry cites a German legal source", () => {
    const germanMarkers = /ArbSchG|DGUV|BetrSichV|GefStoffV|ASR |ArbMedVV|ASiG/;
    for (const entry of OBLIGATIONS_RO) {
      expect(entry.legalBasis).not.toMatch(germanMarkers);
    }
  });
});
