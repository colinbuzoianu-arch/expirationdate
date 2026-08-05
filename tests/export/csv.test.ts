import { describe, it, expect } from "vitest";
import { buildRegisterCsv, type CsvRow } from "@/lib/export/csv";

const HEADER_FIELD_COUNT = 11;

function row(overrides: Partial<CsvRow> = {}): CsvRow {
  return {
    title: "Fire extinguisher inspection",
    type: "EQUIPMENT_INSPECTION",
    subjectLabel: "Extinguisher — Hall B",
    area: "Maintenance",
    ownerLabel: "A. Munteanu",
    legalBasis: "Legea 307/2006 art. 12",
    validFrom: null,
    validUntil: new Date(Date.UTC(2027, 0, 15)),
    status: "valid",
    recurrence: "P1Y",
    catalogueId: "RO-012",
    ...overrides,
  };
}

describe("buildRegisterCsv", () => {
  it("starts with a UTF-8 BOM", () => {
    const csv = buildRegisterCsv([row()]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
  });

  it("preserves Romanian and German diacritics unescaped", () => {
    const csv = buildRegisterCsv([
      row({ title: "Verificare ISCIR — pod rulant", ownerLabel: "Ștefănescu Ioniță" }),
      row({ title: "Prüfung — Druckbehälter", ownerLabel: "Müller Björn" }),
    ]);
    expect(csv).toContain("Verificare ISCIR — pod rulant");
    expect(csv).toContain("Ștefănescu Ioniță");
    expect(csv).toContain("Prüfung — Druckbehälter");
    expect(csv).toContain("Müller Björn");
  });

  it("derives the status column text from the row's status, uppercased", () => {
    const csv = buildRegisterCsv([row({ status: "overdue" }), row({ status: "soon" }), row({ status: "valid" })]);
    const lines = csv.split("\r\n").slice(1); // drop header
    expect(lines[0]).toContain("OVERDUE");
    expect(lines[1]).toContain("SOON");
    expect(lines[2]).toContain("VALID");
  });

  it("every data row has the same field count as the header", () => {
    const csv = buildRegisterCsv([row(), row({ area: null, ownerLabel: null, legalBasis: null, recurrence: null, catalogueId: null })]);
    const lines = csv.replace(/^﻿/, "").split("\r\n");
    for (const line of lines) {
      // naive split is safe here — none of the fixture values contain commas
      expect(line.split(",")).toHaveLength(HEADER_FIELD_COUNT);
    }
  });

  it("quotes and escapes a field that itself contains a comma", () => {
    const csv = buildRegisterCsv([row({ area: "Hall A, Bay 2" })]);
    expect(csv).toContain('"Hall A, Bay 2"');
  });

  it("quotes and doubles internal quotes in a field that contains a quote character", () => {
    const csv = buildRegisterCsv([row({ ownerLabel: 'Site lead "Bob"' })]);
    expect(csv).toContain('"Site lead ""Bob"""');
  });

  it("formats dates as ISO, leaving Valid From blank when absent", () => {
    const csv = buildRegisterCsv([row({ validFrom: new Date(Date.UTC(2026, 0, 1)), validUntil: new Date(Date.UTC(2027, 0, 1)) })]);
    expect(csv).toContain("2026-01-01");
    expect(csv).toContain("2027-01-01");

    const csvNoFrom = buildRegisterCsv([row({ validFrom: null })]);
    const dataLine = csvNoFrom.split("\r\n")[1];
    expect(dataLine.split(",")[6]).toBe(""); // Valid From column, 0-indexed
  });

  it("produces just the header row for an empty register", () => {
    const csv = buildRegisterCsv([]);
    const lines = csv.replace(/^﻿/, "").split("\r\n");
    expect(lines).toHaveLength(1);
    expect(lines[0].split(",")).toHaveLength(HEADER_FIELD_COUNT);
  });
});
