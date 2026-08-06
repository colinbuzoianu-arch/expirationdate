import { describe, it, expect } from "vitest";
import { detectColumns } from "@/lib/import/detect";

describe("detectColumns", () => {
  it("detects English headers", () => {
    const result = detectColumns(["Title", "Type", "Valid until", "Area", "Legal basis", "Recurrence"]);
    expect(result.title).toBe("Title");
    expect(result.type).toBe("Type");
    expect(result.validUntil).toBe("Valid until");
    expect(result.area).toBe("Area");
    expect(result.legalBasis).toBe("Legal basis");
    expect(result.recurrence).toBe("Recurrence");
  });

  it("detects Romanian headers", () => {
    const result = detectColumns(["Denumire", "Tip", "Valabil", "Zona", "Temei legal", "Frecvență"]);
    expect(result.title).toBe("Denumire");
    expect(result.type).toBe("Tip");
    expect(result.validUntil).toBe("Valabil");
    expect(result.area).toBe("Zona");
    expect(result.legalBasis).toBe("Temei legal");
    expect(result.recurrence).toBe("Frecvență");
  });

  it("detects German headers", () => {
    const result = detectColumns(["Bezeichnung", "Kategorie", "Gültig bis", "Bereich", "Rechtsgrundlage", "Turnus"]);
    expect(result.title).toBe("Bezeichnung");
    expect(result.type).toBe("Kategorie");
    expect(result.validUntil).toBe("Gültig bis");
    expect(result.area).toBe("Bereich");
    expect(result.legalBasis).toBe("Rechtsgrundlage");
    expect(result.recurrence).toBe("Turnus");
  });

  it("is case-insensitive and trims whitespace, but returns the original header text", () => {
    const result = detectColumns([" title ", "TYPE"]);
    expect(result.title).toBe(" title ");
    expect(result.type).toBe("TYPE");
  });

  it("leaves fields with no matching header undetected", () => {
    const result = detectColumns(["Random Column"]);
    expect(result.title).toBeUndefined();
    expect(result.type).toBeUndefined();
  });

  it("never guesses subjectLabel, validFrom, or ownerEmail — no brief-specified aliases", () => {
    const result = detectColumns(["Subject", "Valid from", "Owner", "Owner email", "Email"]);
    expect(result.subjectLabel).toBeUndefined();
    expect(result.validFrom).toBeUndefined();
    expect(result.ownerEmail).toBeUndefined();
  });
});
