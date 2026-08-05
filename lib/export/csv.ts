// Hand-rolled, deliberately — this is a 20-line function, not a library.

import type { Status } from "@/lib/domain/status";
import { formatDate } from "@/lib/domain/format";

export interface CsvRow {
  title: string;
  type: string;
  subjectLabel: string;
  area: string | null;
  ownerLabel: string | null;
  legalBasis: string | null;
  validFrom: Date | null;
  validUntil: Date;
  status: Status;
  recurrence: string | null;
  catalogueId: string | null;
}

const HEADER = [
  "Title",
  "Type",
  "Subject",
  "Area",
  "Owner",
  "Legal Basis",
  "Valid From",
  "Valid Until",
  "Status",
  "Recurrence",
  "Catalogue ID",
];

function csvField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function toLine(r: CsvRow): string {
  return [
    r.title,
    r.type,
    r.subjectLabel,
    r.area ?? "",
    r.ownerLabel ?? "",
    r.legalBasis ?? "",
    r.validFrom ? formatDate(r.validFrom) : "",
    formatDate(r.validUntil),
    r.status.toUpperCase(),
    r.recurrence ?? "",
    r.catalogueId ?? "",
  ]
    .map(csvField)
    .join(",");
}

/**
 * UTF-8 BOM first — without it, Excel guesses a non-UTF-8 codepage from the
 * byte content and mangles Romanian/German diacritics (ă, î, ș, ț, ü, ö, ß)
 * on open. Rows are joined with CRLF, the line ending Excel expects.
 */
export function buildRegisterCsv(rows: CsvRow[]): string {
  const BOM = "﻿";
  return BOM + [HEADER.join(","), ...rows.map(toLine)].join("\r\n");
}
