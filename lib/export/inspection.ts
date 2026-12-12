// "Inspector at the door": everything an inspector (ITM, Gewerbeaufsicht,
// BG, an ISO auditor) asks for, in one ZIP. Pure: the route handler fetches
// the files and the register, the sandbox builds the same pack from its
// in-memory data, and this module lays it out identically for both.
//
//   00-read-me.txt        one-page summary: counts, what's overdue, what's missing
//   01-register.csv       the register, the same file as the CSV export
//   02-audit-report.pdf   the audit report with the change history (sandbox: .html)
//   03-evidence/NN Title — Subject/<files>
//   03-evidence/evidence-index.csv  file, uploaded, SHA-256, included yes/no

import type { Status } from "@/lib/domain/status";
import { createTranslator, type Locale } from "@/lib/i18n";
import { formatDataDate } from "@/lib/i18n/dates";
import { createZip, type ZipEntry } from "./zip";

export interface PackEvidence {
  fileName: string;
  uploadedAt: Date;
  sha256: string | null;
  /** The file itself; null when it couldn't be fetched (it's then marked in the index). */
  bytes: Uint8Array | null;
}

export interface PackObligation {
  title: string;
  subjectLabel: string;
  validUntil: Date;
  status: Status;
  evidence: PackEvidence[];
}

export interface Readiness {
  total: number;
  valid: number;
  soon: number;
  overdue: number;
  withoutEvidence: number;
  overdueItems: { title: string; subjectLabel: string; validUntil: Date }[];
  missingItems: { title: string; subjectLabel: string }[];
}

export function computeReadiness(
  obligations: { title: string; subjectLabel: string; validUntil: Date; status: Status; evidenceCount: number }[]
): Readiness {
  const overdueItems = obligations
    .filter((o) => o.status === "overdue")
    .sort((a, b) => a.validUntil.getTime() - b.validUntil.getTime())
    .map(({ title, subjectLabel, validUntil }) => ({ title, subjectLabel, validUntil }));
  const missingItems = obligations
    .filter((o) => o.evidenceCount === 0)
    .map(({ title, subjectLabel }) => ({ title, subjectLabel }));
  return {
    total: obligations.length,
    valid: obligations.filter((o) => o.status === "valid").length,
    soon: obligations.filter((o) => o.status === "soon").length,
    overdue: overdueItems.length,
    withoutEvidence: missingItems.length,
    overdueItems,
    missingItems,
  };
}

/** A folder or file name that is safe on Windows, macOS and Linux. */
export function safeSegment(s: string, max = 80): string {
  const clean = s
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/, "");
  return (clean.slice(0, max).trim() || "-");
}

function csvField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function packFileName(locale: Locale, tenantName: string, now: Date): string {
  const t = createTranslator(locale);
  const slug =
    tenantName
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "ged";
  return `${t("pack.zipName")}-${slug}-${now.toISOString().slice(0, 10)}.zip`;
}

export function buildInspectionPack(input: {
  locale: Locale;
  tenantName: string;
  now: Date;
  obligations: PackObligation[];
  registerCsv: string;
  report: { bytes: Uint8Array | string; extension: "pdf" | "html" };
  /** Placeholder text for evidence whose bytes are null on purpose (the sandbox). */
  placeholder?: string;
}): { zip: Uint8Array; readiness: Readiness; fileName: string } {
  const { locale, now } = input;
  const t = createTranslator(locale);
  const readiness = computeReadiness(
    input.obligations.map((o) => ({ ...o, evidenceCount: o.evidence.length }))
  );

  const evidenceFolder = t("pack.folder.evidence");
  const entries: ZipEntry[] = [];
  const indexLines = [t("pack.index.header")];
  let unavailable = 0;

  const sorted = [...input.obligations].sort((a, b) => a.validUntil.getTime() - b.validUntil.getTime());
  const width = String(sorted.length).length;
  sorted.forEach((o, i) => {
    if (o.evidence.length === 0) return;
    const folder = `${evidenceFolder}/${String(i + 1).padStart(width, "0")} ${safeSegment(`${o.title} — ${o.subjectLabel}`)}`;
    for (const e of o.evidence) {
      const included = e.bytes !== null || Boolean(input.placeholder);
      if (e.bytes) {
        entries.push({ name: `${folder}/${safeSegment(e.fileName, 120)}`, data: e.bytes, date: e.uploadedAt });
      } else if (input.placeholder) {
        entries.push({ name: `${folder}/${safeSegment(e.fileName, 120)}.txt`, data: input.placeholder, date: e.uploadedAt });
      } else {
        unavailable += 1;
      }
      indexLines.push(
        [
          o.title,
          o.subjectLabel,
          e.fileName,
          e.uploadedAt.toISOString().slice(0, 10),
          e.sha256 ?? "",
          included ? t("pack.index.yes") : t("pack.index.no"),
        ]
          .map(csvField)
          .join(",")
      );
    }
  });

  const date = formatDataDate(now, locale);
  const readme = [
    t("pack.readme.title", { tenant: input.tenantName }),
    t("pack.readme.generated", { date }),
    "",
    t("pack.readme.summary", {
      total: readiness.total,
      valid: readiness.valid,
      soon: readiness.soon,
      overdue: readiness.overdue,
      missing: readiness.withoutEvidence,
    }),
    "",
    t("pack.readme.contents"),
    `- ${t("pack.file.readme")}: ${t("inspection.contents.readme")}`,
    `- ${t("pack.file.register")}: ${t("inspection.contents.register")}`,
    `- ${t("pack.file.report")}.${input.report.extension}: ${t("inspection.contents.report")}`,
    `- ${evidenceFolder}/: ${t("inspection.contents.evidence")}`,
    ...(readiness.overdueItems.length
      ? ["", t("pack.readme.overdue"), ...readiness.overdueItems.map((o) => `- ${o.title} — ${o.subjectLabel} (${t("inspection.ready.overdueItem", { date: formatDataDate(o.validUntil, locale) })})`)]
      : []),
    ...(readiness.missingItems.length
      ? ["", t("pack.readme.missing"), ...readiness.missingItems.map((o) => `- ${o.title} — ${o.subjectLabel}`)]
      : []),
    "",
    t("pack.readme.integrity"),
    ...(unavailable ? [t("pack.readme.unavailable", { count: unavailable })] : []),
    "",
  ].join("\r\n");

  const files: ZipEntry[] = [
    { name: t("pack.file.readme"), data: "﻿" + readme, date: now },
    { name: t("pack.file.register"), data: input.registerCsv, date: now },
    { name: `${t("pack.file.report")}.${input.report.extension}`, data: input.report.bytes, date: now },
    ...entries,
    ...(indexLines.length > 1
      ? [{ name: `${evidenceFolder}/${t("pack.file.index")}`, data: "﻿" + indexLines.join("\r\n"), date: now }]
      : []),
  ];

  return { zip: createZip(files), readiness, fileName: packFileName(locale, input.tenantName, now) };
}
