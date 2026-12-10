// CSV/XLSX import — parsing and normalization only. No auth, no db, no
// framework: these functions take strings and buffers, return data or null,
// and never throw on malformed user input (a bad cell is a validation
// error for the review UI to show, not a crash).

import { ObligationType } from "@prisma/client";

export interface ParsedRow {
  rowNumber: number;
  raw: Record<string, string>;
  errors: { field: string; message: string }[];
}

export interface ParsedSheet {
  headers: string[];
  rows: Record<string, string>[];
}

export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024;

const ISO_DATE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
const DOT_DATE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;
const SLASH_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

function toUtcDate(year: number, month: number, day: number): Date | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  // Rejects e.g. 31.02.2026 — Date.UTC rolls that into March, which won't
  // match the day/month we asked for.
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * Tries YYYY-MM-DD, DD.MM.YYYY, then the slash form DD/MM/YYYY or
 * MM/DD/YYYY: whichever segment can't be a month (>12) settles it; if both
 * segments are ambiguous (<=12), defaults to DD/MM/YYYY — the convention in
 * GED's primary markets (RO/DE). Never throws; returns null on anything
 * unparseable or a calendar date that doesn't exist.
 */
export function parseDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  let m = ISO_DATE.exec(trimmed);
  if (m) return toUtcDate(Number(m[1]), Number(m[2]), Number(m[3]));

  m = DOT_DATE.exec(trimmed);
  if (m) return toUtcDate(Number(m[3]), Number(m[2]), Number(m[1]));

  m = SLASH_DATE.exec(trimmed);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const year = Number(m[3]);
    if (a > 12) return toUtcDate(year, b, a);
    if (b > 12) return toUtcDate(year, a, b);
    return toUtcDate(year, b, a);
  }

  return null;
}

const TYPE_ALIASES: [string, ObligationType][] = [
  ["training", ObligationType.TRAINING],
  ["ppe", ObligationType.PPE],
  ["equipment", ObligationType.EQUIPMENT_INSPECTION],
  ["fire", ObligationType.FIRE_SAFETY],
  ["electrical", ObligationType.ELECTRICAL],
  ["chemical", ObligationType.SDS_REVIEW],
  ["sds", ObligationType.SDS_REVIEW],
  ["iscir", ObligationType.ISCIR],
  ["iso", ObligationType.ISO_AUDIT],
  ["height", ObligationType.WORK_AT_HEIGHT],
  ["authorization", ObligationType.AUTHORIZATION],
  ["authorisation", ObligationType.AUTHORIZATION],
  ["permit", ObligationType.AUTHORIZATION],
  ["insurance", ObligationType.INSURANCE],
];

/**
 * Case-insensitive match against the ObligationType enum, first by exact
 * name then by known alias substring. A blank cell or anything unrecognized
 * imports as CUSTOM rather than blocking the row — the review UI flags that
 * with a warning, not an error.
 */
export function parseObligationType(value: string): ObligationType {
  const key = value.trim().toLowerCase();
  if (key) {
    const exact = Object.values(ObligationType).find((t) => t.toLowerCase() === key);
    if (exact) return exact;
    for (const [alias, type] of TYPE_ALIASES) {
      if (key.includes(alias)) return type;
    }
  }
  return ObligationType.CUSTOM;
}

// Matched as substrings, longest-lived first: "halbjährlich" has to beat
// "jährlich", and "alle 2 Jahre" has to beat "jahr". A German register writes
// its periodicity as free text ("alle 2 Jahre", "halbjährlich", "vierteljährlich"),
// an English one as "every 6 months" — both have to land on an ISO duration.
const RECURRENCE_ALIASES: [string, string][] = [
  ["90d", "P90D"],
  ["90 day", "P90D"],
  ["90 zile", "P90D"],
  ["90 tage", "P90D"],
  ["quarterly", "P90D"],
  ["vierteljähr", "P90D"],
  ["6mo", "P6M"],
  ["6 month", "P6M"],
  ["6 luni", "P6M"],
  ["6 monate", "P6M"],
  ["halbjähr", "P6M"],
  ["2yr", "P2Y"],
  ["2 year", "P2Y"],
  ["2 ani", "P2Y"],
  ["2 jahre", "P2Y"],
  ["zweijähr", "P2Y"],
  ["3yr", "P3Y"],
  ["3 year", "P3Y"],
  ["3 ani", "P3Y"],
  ["3 jahre", "P3Y"],
  ["dreijähr", "P3Y"],
  ["annual", "P1Y"],
  ["anual", "P1Y"],
  ["yearly", "P1Y"],
  ["jährlich", "P1Y"],
  ["jaehrlich", "P1Y"],
  ["1 jahr", "P1Y"],
  ["1 year", "P1Y"],
  ["one-off", ""],
  ["one off", ""],
  ["einmalig", ""],
  ["none", ""],
];

/**
 * Normalizes free-text recurrence to an ISO-8601 duration ("P1Y" etc.), or
 * null for one-off / anything unrecognized. Unlike type, an unrecognized
 * recurrence isn't flagged — it's an optional field and null (one-off) is
 * always a safe fallback.
 */
export function parseRecurrence(value: string): string | null {
  const key = value.trim().toLowerCase();
  if (!key) return null;
  for (const [alias, iso] of RECURRENCE_ALIASES) {
    if (key.includes(alias)) return iso || null;
  }
  return null;
}

/**
 * Reads the first sheet of a .csv or .xlsx file into a header row + string
 * rows (blank rows dropped). The "xlsx" import is dynamic so this
 * Node-oriented dependency never lands in a client bundle just because a
 * client component imports the pure functions above from this same module.
 */
export async function parseSpreadsheetFile(buffer: Buffer): Promise<ParsedSheet> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return { headers: [], rows: [] };

  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: false,
    defval: "",
  }) as unknown[][];
  if (matrix.length === 0) return { headers: [], rows: [] };

  const headers = matrix[0].map((h) => String(h ?? "").trim());
  const rows = matrix
    .slice(1)
    .filter((r) => r.some((cell) => String(cell ?? "").trim() !== ""))
    .map((r) => {
      const row: Record<string, string> = {};
      headers.forEach((h, i) => {
        row[h] = String(r[i] ?? "").trim();
      });
      return row;
    });

  return { headers, rows };
}
