import { describe, it, expect } from "vitest";
import { evaluateTrigger } from "@/lib/catalogue/evaluate";
import type { IntakeAnswers, TriggerPredicate } from "@/lib/catalogue/types";

const baseAnswers: IntakeAnswers = {
  country: "RO",
  industry: "manufacturing_metal",
  headcount: 80,
  sites: 1,
  has_lifting_equipment: true,
  lifting_types: ["overhead_crane", "forklift"],
  has_pressure_vessels: false,
  has_chemicals: true,
  has_work_at_height: true,
  has_electrical_installations: true,
};

describe("evaluateTrigger — always", () => {
  it("is true for { always: true }", () => {
    expect(evaluateTrigger({ always: true }, baseAnswers)).toBe(true);
  });
});

describe("evaluateTrigger — equals", () => {
  it("matches an equal field value", () => {
    expect(evaluateTrigger({ field: "industry", equals: "manufacturing_metal" }, baseAnswers)).toBe(
      true
    );
  });

  it("rejects a non-matching field value", () => {
    expect(evaluateTrigger({ field: "industry", equals: "retail" }, baseAnswers)).toBe(false);
  });

  it("works for boolean fields", () => {
    expect(evaluateTrigger({ field: "has_chemicals", equals: true }, baseAnswers)).toBe(true);
    expect(evaluateTrigger({ field: "has_pressure_vessels", equals: true }, baseAnswers)).toBe(false);
  });
});

describe("evaluateTrigger — gte/lte", () => {
  it("matches gte at and above the boundary", () => {
    expect(evaluateTrigger({ field: "headcount", gte: 80 }, baseAnswers)).toBe(true);
    expect(evaluateTrigger({ field: "headcount", gte: 81 }, baseAnswers)).toBe(false);
    expect(evaluateTrigger({ field: "headcount", gte: 50 }, baseAnswers)).toBe(true);
  });

  it("matches lte at and below the boundary", () => {
    expect(evaluateTrigger({ field: "headcount", lte: 80 }, baseAnswers)).toBe(true);
    expect(evaluateTrigger({ field: "headcount", lte: 79 }, baseAnswers)).toBe(false);
  });

  it("combines gte and lte as an inclusive range", () => {
    expect(evaluateTrigger({ field: "headcount", gte: 10, lte: 100 }, baseAnswers)).toBe(true);
    expect(evaluateTrigger({ field: "headcount", gte: 10, lte: 50 }, baseAnswers)).toBe(false);
  });

  it("returns false for a non-numeric field, never throws", () => {
    expect(evaluateTrigger({ field: "industry", gte: 5 }, baseAnswers)).toBe(false);
  });
});

describe("evaluateTrigger — includes", () => {
  it("matches when the array field includes the value", () => {
    expect(evaluateTrigger({ field: "lifting_types", includes: "forklift" }, baseAnswers)).toBe(true);
  });

  it("rejects when the array field doesn't include the value", () => {
    expect(evaluateTrigger({ field: "lifting_types", includes: "hoist" }, baseAnswers)).toBe(false);
  });

  it("returns false for a non-array field, never throws", () => {
    expect(evaluateTrigger({ field: "industry", includes: "metal" }, baseAnswers)).toBe(false);
  });
});

describe("evaluateTrigger — and/or composition", () => {
  it("and requires every branch to match", () => {
    const trigger: TriggerPredicate = {
      and: [
        { field: "has_lifting_equipment", equals: true },
        { field: "lifting_types", includes: "forklift" },
      ],
    };
    expect(evaluateTrigger(trigger, baseAnswers)).toBe(true);
    expect(evaluateTrigger(trigger, { ...baseAnswers, has_lifting_equipment: false })).toBe(false);
  });

  it("or requires at least one branch to match", () => {
    const trigger: TriggerPredicate = {
      or: [
        { field: "industry", equals: "retail" },
        { field: "headcount", gte: 50 },
      ],
    };
    expect(evaluateTrigger(trigger, baseAnswers)).toBe(true);
    expect(evaluateTrigger(trigger, { ...baseAnswers, headcount: 5 })).toBe(false);
  });

  it("nests and/or arbitrarily deep, matching RO-042's real shape", () => {
    const trigger: TriggerPredicate = {
      and: [
        { field: "has_lifting_equipment", equals: true },
        {
          or: [
            { field: "lifting_types", includes: "overhead_crane" },
            { field: "lifting_types", includes: "forklift" },
          ],
        },
      ],
    };
    expect(evaluateTrigger(trigger, baseAnswers)).toBe(true);
    expect(evaluateTrigger(trigger, { ...baseAnswers, lifting_types: ["hoist"] })).toBe(false);
  });

  it("an empty `and` array is vacuously true (no constraints to fail)", () => {
    expect(evaluateTrigger({ and: [] }, baseAnswers)).toBe(true);
  });

  it("an empty `or` array is vacuously false (nothing matched)", () => {
    expect(evaluateTrigger({ or: [] }, baseAnswers)).toBe(false);
  });
});

describe("evaluateTrigger — fails closed on malformed shapes", () => {
  it("a field predicate with no recognised comparator returns false", () => {
    const malformed = { field: "industry" } as unknown as TriggerPredicate;
    expect(evaluateTrigger(malformed, baseAnswers)).toBe(false);
  });

  it("a completely empty object returns false, not true", () => {
    const malformed = {} as unknown as TriggerPredicate;
    expect(evaluateTrigger(malformed, baseAnswers)).toBe(false);
  });

  it("an unrecognised top-level key returns false", () => {
    const malformed = { unknownShape: true } as unknown as TriggerPredicate;
    expect(evaluateTrigger(malformed, baseAnswers)).toBe(false);
  });

  it("null/undefined trigger returns false rather than throwing", () => {
    expect(evaluateTrigger(null as unknown as TriggerPredicate, baseAnswers)).toBe(false);
    expect(evaluateTrigger(undefined as unknown as TriggerPredicate, baseAnswers)).toBe(false);
  });
});
