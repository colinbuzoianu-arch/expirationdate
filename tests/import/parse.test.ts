import { describe, it, expect } from "vitest";
import { ObligationType } from "@prisma/client";
import { parseDate, parseObligationType, parseRecurrence } from "@/lib/import/parse";

describe("parseDate", () => {
  it("parses ISO YYYY-MM-DD", () => {
    expect(parseDate("2026-08-30")?.toISOString().slice(0, 10)).toBe("2026-08-30");
  });

  it("parses DD.MM.YYYY", () => {
    expect(parseDate("30.08.2026")?.toISOString().slice(0, 10)).toBe("2026-08-30");
  });

  it("parses single-digit DD.MM.YYYY", () => {
    expect(parseDate("5.6.2026")?.toISOString().slice(0, 10)).toBe("2026-06-05");
  });

  it("parses DD/MM/YYYY when the first segment can't be a month", () => {
    expect(parseDate("30/08/2026")?.toISOString().slice(0, 10)).toBe("2026-08-30");
  });

  it("parses MM/DD/YYYY when the second segment can't be a month", () => {
    expect(parseDate("08/30/2026")?.toISOString().slice(0, 10)).toBe("2026-08-30");
  });

  it("defaults an ambiguous slash date to DD/MM/YYYY", () => {
    // both segments <=12 — European default: day=05, month=06
    expect(parseDate("05/06/2026")?.toISOString().slice(0, 10)).toBe("2026-06-05");
  });

  it("returns null, never throws, on garbage or empty input", () => {
    expect(parseDate("not a date")).toBeNull();
    expect(parseDate("")).toBeNull();
    expect(parseDate("   ")).toBeNull();
  });

  it("returns null for a calendar date that doesn't exist", () => {
    expect(parseDate("31.02.2026")).toBeNull();
  });
});

describe("parseObligationType", () => {
  it.each([
    ["Training", ObligationType.TRAINING],
    ["training", ObligationType.TRAINING],
    ["PPE", ObligationType.PPE],
    ["Equipment", ObligationType.EQUIPMENT_INSPECTION],
    ["Equipment Inspection", ObligationType.EQUIPMENT_INSPECTION],
    ["Fire", ObligationType.FIRE_SAFETY],
    ["Fire Safety", ObligationType.FIRE_SAFETY],
    ["Electrical", ObligationType.ELECTRICAL],
    ["Chemical", ObligationType.SDS_REVIEW],
    ["SDS", ObligationType.SDS_REVIEW],
    ["ISCIR", ObligationType.ISCIR],
    ["ISO", ObligationType.ISO_AUDIT],
    ["Height", ObligationType.WORK_AT_HEIGHT],
    ["Work at height", ObligationType.WORK_AT_HEIGHT],
    ["Authorization", ObligationType.AUTHORIZATION],
    ["Permit", ObligationType.AUTHORIZATION],
    ["Insurance", ObligationType.INSURANCE],
  ])("maps %s to %s", (input, expected) => {
    expect(parseObligationType(input)).toBe(expected);
  });

  it("matches an exact enum value regardless of case", () => {
    expect(parseObligationType("equipment_inspection")).toBe(ObligationType.EQUIPMENT_INSPECTION);
  });

  it("falls back to CUSTOM for anything unrecognized or blank", () => {
    expect(parseObligationType("Something else entirely")).toBe(ObligationType.CUSTOM);
    expect(parseObligationType("")).toBe(ObligationType.CUSTOM);
    expect(parseObligationType("   ")).toBe(ObligationType.CUSTOM);
  });
});

describe("parseRecurrence", () => {
  it.each([
    ["Annual", "P1Y"],
    ["annual", "P1Y"],
    ["Anual", "P1Y"],
    ["2yr", "P2Y"],
    ["3yr", "P3Y"],
    ["6mo", "P6M"],
    ["90d", "P90D"],
    // Free text as a German register writes it. "halbjährlich" must not be
    // swallowed by the "jährlich" alias.
    ["jährlich", "P1Y"],
    ["Jährlich", "P1Y"],
    ["jaehrlich", "P1Y"],
    ["halbjährlich", "P6M"],
    ["alle 6 Monate", "P6M"],
    ["alle 2 Jahre", "P2Y"],
    ["zweijährlich", "P2Y"],
    ["alle 3 Jahre", "P3Y"],
    ["vierteljährlich", "P90D"],
    ["alle 90 Tage", "P90D"],
    // And as an English one does.
    ["annually", "P1Y"],
    ["every 6 months", "P6M"],
    ["every 2 years", "P2Y"],
    ["every 3 years", "P3Y"],
    ["quarterly", "P90D"],
  ])("maps %s to %s", (input, expected) => {
    expect(parseRecurrence(input)).toBe(expected);
  });

  it("returns null for one-off, none, blank, and unrecognized values", () => {
    expect(parseRecurrence("einmalig")).toBeNull();
    expect(parseRecurrence("One-off")).toBeNull();
    expect(parseRecurrence("None")).toBeNull();
    expect(parseRecurrence("")).toBeNull();
    expect(parseRecurrence("whenever we get to it")).toBeNull();
  });
});
