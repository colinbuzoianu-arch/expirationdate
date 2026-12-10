// The sample register behind "use the sample file" on the import screen. It
// is messy on purpose, and the mess is the point: these tests pin that each
// language's file still trips every warning the import preview exists to
// show, and that the product's parsers recognise its headers.
import { describe, it, expect } from "vitest";
import { ObligationType } from "@prisma/client";
import { detectColumns } from "@/lib/import/detect";
import { parseDate, parseObligationType, parseRecurrence } from "@/lib/import/parse";
import { sampleImportCsv } from "@/lib/sandbox/sampleImport";
import type { Locale } from "@/lib/i18n";

const LOCALES: Locale[] = ["ro", "de", "en"];

/** Enough of a CSV reader for a file we wrote ourselves: quoted fields only. */
function parseCsv(text: string): { headers: string[]; rows: string[][] } {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') quoted = false;
      else field += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") field += ch;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
  }
  const [headers = [], ...data] = rows;
  return { headers: headers.map((h) => h.trim()), rows: data };
}

describe.each(LOCALES)("the %s sample register", (locale) => {
  const { headers, rows } = parseCsv(sampleImportCsv(locale));
  const detected = detectColumns(headers);
  const col = (name: "title" | "type" | "validUntil" | "recurrence") =>
    headers.indexOf(detected[name] ?? "__none__");

  it("has eight columns and ten rows", () => {
    expect(headers.length).toBe(8);
    expect(rows.length).toBe(10);
  });

  it("gets its title and type columns auto-detected", () => {
    expect(detected.title).toBeTruthy();
    expect(detected.type).toBeTruthy();
  });

  it("contains exactly one row with no title, for the preview to reject", () => {
    const titleAt = col("title");
    const untitled = rows.filter((r) => !r[titleAt]?.trim());
    expect(untitled.length).toBe(1);
  });

  it("contains one impossible date, for the preview to reject", () => {
    const untilAt = headers.findIndex((h) => /valid until|valabil pana la|gültig bis/i.test(h));
    const unparseable = rows.filter((r) => !parseDate(r[untilAt] ?? ""));
    expect(unparseable.length).toBe(1);
    expect(rows.some((r) => (r[untilAt] ?? "").startsWith("31.02."))).toBe(true);
  });

  it("mixes three date formats in one column, the way a real register does", () => {
    const untilAt = headers.findIndex((h) => /valid until|valabil pana la|gültig bis/i.test(h));
    const values = rows.map((r) => r[untilAt] ?? "");
    expect(values.some((v) => /^\d{4}-\d{2}-\d{2}$/.test(v))).toBe(true);
    expect(values.some((v) => /^\d{2}\.\d{2}\.\d{4}$/.test(v))).toBe(true);
    expect(values.some((v) => /^\d{2}\/\d{2}\/\d{4}$/.test(v))).toBe(true);
  });

  it("contains exactly one unrecognised type, for the preview to warn about", () => {
    const typeAt = col("type");
    const unknown = rows.filter((r) => parseObligationType(r[typeAt] ?? "") === ObligationType.CUSTOM);
    expect(unknown.length).toBe(1);
  });

  it("writes its periodicity as free text the parser still recognises", () => {
    const recAt = headers.findIndex((h) => /frecventa|turnus|frequency/i.test(h));
    expect(recAt).toBeGreaterThan(-1);
    const parsed = rows.map((r) => parseRecurrence(r[recAt] ?? ""));
    expect(parsed.every((p) => p !== null)).toBe(true);
    expect(new Set(parsed).size).toBeGreaterThan(1);
  });
});

describe("the German and English samples", () => {
  it("cite German law, not Romanian", () => {
    for (const locale of ["de", "en"] as Locale[]) {
      const csv = sampleImportCsv(locale);
      expect(csv).toMatch(/ArbSchG|DGUV|BetrSichV|ASR |REACH/);
      expect(csv).not.toMatch(/HG \d|Legea|OMAI|PT R1/);
    }
  });

  it("leaves the Romanian sample untouched", () => {
    expect(sampleImportCsv("ro")).toContain("Denumire,Tip,Zona,Valabil pana la");
  });
});
