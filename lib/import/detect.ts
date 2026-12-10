// Column auto-detection for the CSV/XLSX import mapping step. Pure and
// framework-free, same as parse.ts — matches file column headers against
// known names in EN/RO/DE so the user's dropdowns start pre-filled.

export type ImportField =
  | "title"
  | "type"
  | "validUntil"
  | "subjectLabel"
  | "area"
  | "legalBasis"
  | "recurrence"
  | "validFrom"
  | "ownerEmail";

export const IMPORT_FIELDS: ImportField[] = [
  "title",
  "type",
  "validUntil",
  "subjectLabel",
  "area",
  "legalBasis",
  "recurrence",
  "validFrom",
  "ownerEmail",
];

export const REQUIRED_IMPORT_FIELDS: ImportField[] = ["title", "type", "validUntil"];

// Matched whole, not as substrings, so "Valabil pana la" does not quietly
// become "valabil". The Romanian list is deliberately unchanged: /sandbox is
// a live outreach link and its walkthrough leaves the same columns to be
// mapped by hand as it always has.
const HEADER_ALIASES: Record<ImportField, string[]> = {
  title: ["title", "obligation", "name", "denumire", "bezeichnung"],
  type: ["type", "tip", "typ", "category", "categorie", "kategorie"],
  validUntil: [
    "valid until",
    "expiry",
    "expires",
    "expiry date",
    "valabil",
    "gültig bis",
    "gultig bis",
    "ablaufdatum",
    "ablauf",
  ],
  area: ["area", "department", "zona", "bereich", "abteilung"],
  legalBasis: ["legal basis", "temei legal", "rechtsgrundlage"],
  recurrence: [
    "recurrence",
    "cycle",
    "frequency",
    "frecvență",
    "frecventa",
    "turnus",
    "frequenz",
    "häufigkeit",
    "intervall",
  ],
  subjectLabel: ["subject", "objekt"],
  validFrom: ["valid from", "issued", "issued on", "gültig ab", "gultig ab", "ausgestellt am"],
  ownerEmail: ["owner", "owner email", "responsible", "verantwortlich", "verantwortliche"],
};

/**
 * Matches file column headers (case-insensitive, trimmed) against known
 * names. Returns at most one header per field — the first match found, in
 * IMPORT_FIELDS order. The caller lets the user override every guess.
 */
export function detectColumns(headers: string[]): Partial<Record<ImportField, string>> {
  const normalized = headers.map((h) => ({ header: h, key: h.trim().toLowerCase() }));
  const result: Partial<Record<ImportField, string>> = {};

  for (const field of IMPORT_FIELDS) {
    const aliases = HEADER_ALIASES[field];
    if (aliases.length === 0) continue;
    const match = normalized.find((h) => aliases.includes(h.key));
    if (match) result[field] = match.header;
  }

  return result;
}
