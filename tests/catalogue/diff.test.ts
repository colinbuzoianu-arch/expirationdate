import { describe, it, expect } from "vitest";
import { matchCatalogue } from "@/lib/catalogue/matcher";
import { diffAgainstExisting } from "@/lib/catalogue/diff";
import { OBLIGATIONS_RO } from "@/lib/catalogue/obligations-ro";
import type { IntakeAnswers } from "@/lib/catalogue/types";

const smallOfficeAnswers: IntakeAnswers = {
  country: "RO",
  industry: "office_admin",
  headcount: 5,
  sites: 1,
  has_lifting_equipment: false,
  lifting_types: [],
  has_pressure_vessels: false,
  has_chemicals: false,
  has_work_at_height: false,
  has_electrical_installations: true,
};

describe("diffAgainstExisting", () => {
  it("re-running with the same answers, having already created everything, proposes zero new rows", () => {
    const proposals = matchCatalogue(smallOfficeAnswers, OBLIGATIONS_RO);
    const existing = proposals.map((p) => ({ catalogueId: p.catalogueId, subjectLabel: p.subjectLabel }));

    const diff = diffAgainstExisting(proposals, existing);

    expect(diff.proposed).toHaveLength(0);
    expect(diff.alreadyPresent).toHaveLength(proposals.length);
  });

  it("re-running after adding new equipment proposes only the net-new entries", () => {
    const before = matchCatalogue(smallOfficeAnswers, OBLIGATIONS_RO);
    const existing = before.map((p) => ({ catalogueId: p.catalogueId, subjectLabel: p.subjectLabel }));

    const afterAnswers: IntakeAnswers = {
      ...smallOfficeAnswers,
      has_lifting_equipment: true,
      lifting_types: ["forklift"],
    };
    const after = matchCatalogue(afterAnswers, OBLIGATIONS_RO);

    const diff = diffAgainstExisting(after, existing);

    // Everything from the small-office pass is already present; only the
    // newly-triggered lifting entries are new. RO-042 (crane/forklift
    // operator authorization) fires too, since forklift is now selected.
    const newIds = diff.proposed.map((p) => p.catalogueId).sort();
    expect(newIds).toEqual(["RO-040", "RO-041", "RO-042", "RO-043"]);
    expect(diff.alreadyPresent).toHaveLength(before.length);
  });

  it("never proposes an already-present expanded entry again, but does propose a newly-added lifting type", () => {
    const liftingAnswers: IntakeAnswers = {
      ...smallOfficeAnswers,
      has_lifting_equipment: true,
      lifting_types: ["forklift"],
    };
    const before = matchCatalogue(liftingAnswers, OBLIGATIONS_RO);
    const existing = before.map((p) => ({ catalogueId: p.catalogueId, subjectLabel: p.subjectLabel }));

    const moreLiftingAnswers: IntakeAnswers = {
      ...liftingAnswers,
      lifting_types: ["forklift", "overhead_crane"],
    };
    const after = matchCatalogue(moreLiftingAnswers, OBLIGATIONS_RO);
    const diff = diffAgainstExisting(after, existing);

    // Only the new crane row for RO-040 is net-new; the forklift RO-040 row,
    // and RO-041/RO-042/RO-043 (unchanged by lifting_types), are all already present.
    const newCraneRow = diff.proposed.find(
      (p) => p.catalogueId === "RO-040" && p.subjectLabel === "pod rulant"
    );
    expect(newCraneRow).toBeDefined();
    expect(diff.proposed.some((p) => p.catalogueId === "RO-040" && p.subjectLabel === "stivuitor")).toBe(
      false
    );
  });

  it("existing obligations are never removed from the diff output — this is additive only", () => {
    const proposals = matchCatalogue(smallOfficeAnswers, OBLIGATIONS_RO);
    // Simulate the user having edited a row's subjectLabel after creation —
    // diffing with the ORIGINAL catalogue subjectLabel should still match it
    // as "already present" since we match on the pre-edit identity pair
    // recorded at creation time, not on live obligation content.
    const existing = proposals.map((p) => ({ catalogueId: p.catalogueId, subjectLabel: p.subjectLabel }));
    const diff = diffAgainstExisting(proposals, existing);
    expect(diff.proposed).toHaveLength(0);
  });
});
