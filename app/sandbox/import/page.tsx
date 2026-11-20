"use client";

// Mirror of app/dashboard/import/ImportClient.tsx, same three steps
// (upload → map → preview). The one real difference: the real page posts the
// file to a Server Action to be parsed, while here the whole parse happens in
// the browser — a sandbox visitor's spreadsheet should never leave their
// machine. Column detection, date parsing and type normalisation all come
// from the product's own pure modules, so the mapping a visitor sees is the
// mapping they'd get with an account.

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ObligationType } from "@prisma/client";
import { parseDate, parseObligationType, parseRecurrence, MAX_IMPORT_FILE_BYTES } from "@/lib/import/parse";
import { detectColumns, IMPORT_FIELDS, REQUIRED_IMPORT_FIELDS, type ImportField } from "@/lib/import/detect";
import { formatDate } from "@/lib/domain/format";
import { useSandbox, can } from "@/lib/sandbox/store";
import { SAMPLE_IMPORT_CSV } from "@/lib/sandbox/sampleImport";
import { t, SANDBOX_RO } from "@/lib/sandbox/t";

type Step = "upload" | "map" | "preview";

const FIELD_LABEL_KEYS: Record<ImportField, string> = {
  title: "import.field.title",
  type: "import.field.type",
  validUntil: "import.field.validUntil",
  subjectLabel: "import.field.subjectLabel",
  area: "import.field.area",
  legalBasis: "import.field.legalBasis",
  recurrence: "import.field.recurrence",
  validFrom: "import.field.validFrom",
  ownerEmail: "import.field.ownerEmail",
};

interface PreviewRow {
  rowNumber: number;
  title: string;
  type: ObligationType;
  typeUnknown: boolean;
  subjectLabel: string;
  area: string | null;
  legalBasis: string | null;
  validFrom: Date | null;
  validUntil: Date | null;
  recurrence: string | null;
  errors: { field: "title" | "validUntil"; message: string }[];
}

/** Minimal RFC-4180 reader: quoted fields, doubled quotes, CR/LF rows. */
function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const matrix: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      matrix.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    matrix.push(row);
  }

  // Strip the UTF-8 BOM the product's own export writes, so a round-trip
  // (export CSV → import it back) doesn't turn the first header into "﻿Title".
  if (matrix.length > 0 && matrix[0][0]) matrix[0][0] = matrix[0][0].replace(/^﻿/, "");

  const [headerRow = [], ...dataRows] = matrix;
  const headers = headerRow.map((h) => h.trim());
  const rows = dataRows
    .filter((r) => r.some((c) => c.trim() !== ""))
    .map((r) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        obj[h] = (r[idx] ?? "").trim();
      });
      return obj;
    });

  return { headers, rows };
}

export default function SandboxImportPage() {
  const router = useRouter();
  const sb = useSandbox();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("upload");
  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, ImportField | "">>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fieldToHeader = useMemo(() => {
    const m: Partial<Record<ImportField, string>> = {};
    for (const [header, field] of Object.entries(mapping)) {
      if (field) m[field] = header;
    }
    return m;
  }, [mapping]);

  const missingRequired = REQUIRED_IMPORT_FIELDS.filter((f) => !fieldToHeader[f]);

  const preview: PreviewRow[] = useMemo(() => {
    if (step !== "preview") return [];

    return rows.map((raw, idx) => {
      const cell = (field: ImportField) => {
        const header = fieldToHeader[field];
        return (header ? raw[header] : "")?.trim() ?? "";
      };

      const titleValue = cell("title");
      const type = parseObligationType(cell("type"));
      const validUntilRaw = cell("validUntil");
      const validUntil = parseDate(validUntilRaw);
      const validFromRaw = cell("validFrom");

      const errors: PreviewRow["errors"] = [];
      if (!titleValue) errors.push({ field: "title", message: t("import.error.missingTitle") });
      if (!validUntil) errors.push({ field: "validUntil", message: t("import.error.badDate") });

      return {
        rowNumber: idx + 1,
        title: titleValue,
        type,
        typeUnknown: type === ObligationType.CUSTOM,
        subjectLabel: cell("subjectLabel") || titleValue,
        area: cell("area") || null,
        legalBasis: cell("legalBasis") || null,
        validFrom: validFromRaw ? parseDate(validFromRaw) : null,
        validUntil,
        recurrence: parseRecurrence(cell("recurrence")),
        errors,
      };
    });
  }, [step, rows, fieldToHeader]);

  const validRows = preview.filter((r) => r.errors.length === 0);

  if (!can(sb.state.role, "obligation.create")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{SANDBOX_RO.viewerBlocked}</p>
        <Link href="/sandbox" className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  function applySheet(name: string, sheet: { headers: string[]; rows: Record<string, string>[] }) {
    if (sheet.rows.length === 0) {
      setError(t("import.error.empty"));
      return;
    }

    const detected = detectColumns(sheet.headers);
    const initialMapping: Record<string, ImportField | ""> = {};
    for (const h of sheet.headers) initialMapping[h] = "";
    for (const field of IMPORT_FIELDS) {
      const header = detected[field];
      if (header) initialMapping[header] = field;
    }

    setFileName(name);
    setHeaders(sheet.headers);
    setRows(sheet.rows);
    setMapping(initialMapping);
    setStep("map");
  }

  function resetToUpload() {
    setStep("upload");
    setFileName(null);
    setHeaders([]);
    setRows([]);
    setMapping({});
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleUpload() {
    const file = fileInputRef.current?.files?.[0];
    setError(null);

    if (!file) {
      setError(t("import.error.noFile"));
      return;
    }
    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      setError(t("import.error.unsupportedType"));
      return;
    }
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setError(t("import.error.tooLarge"));
      return;
    }

    setPending(true);
    try {
      if (/\.csv$/i.test(file.name)) {
        applySheet(file.name, parseCsv(await file.text()));
      } else {
        // SheetJS runs just as happily in the browser; it reads any
        // ArrayBuffer-backed view, so there's no Buffer to construct here.
        const XLSX = await import("xlsx");
        const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: "array" });
        const sheetName = wb.SheetNames[0];
        if (!sheetName) {
          setError(t("import.error.empty"));
          return;
        }
        const matrix = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
          header: 1,
          raw: false,
          defval: "",
        }) as unknown[][];
        const headerRow = (matrix[0] ?? []).map((h) => String(h ?? "").trim());
        const dataRows = matrix
          .slice(1)
          .filter((r) => r.some((c) => String(c ?? "").trim() !== ""))
          .map((r) => {
            const obj: Record<string, string> = {};
            headerRow.forEach((h, i) => {
              obj[h] = String(r[i] ?? "").trim();
            });
            return obj;
          });
        applySheet(file.name, { headers: headerRow, rows: dataRows });
      }
    } catch {
      setError(t("import.error.parseFailed"));
    } finally {
      setPending(false);
    }
  }

  function handleFieldChange(header: string, field: ImportField | "") {
    setMapping((prev) => {
      const next = { ...prev };
      if (field) {
        for (const h of Object.keys(next)) {
          if (h !== header && next[h] === field) next[h] = "";
        }
      }
      next[header] = field;
      return next;
    });
  }

  function goToPreview() {
    setError(null);
    if (missingRequired.length > 0) {
      setError(
        t("import.error.missingMapping", {
          fields: missingRequired.map((f) => t(FIELD_LABEL_KEYS[f])).join(", "),
        })
      );
      return;
    }
    setStep("preview");
  }

  function handleConfirm() {
    setError(null);
    if (validRows.length === 0) {
      setError(t("import.error.nothingValid"));
      return;
    }

    const count = sb.importObligations(
      validRows.map((r) => ({
        type: r.type,
        subjectType: "PERSON" as const,
        title: r.title,
        subjectLabel: r.subjectLabel,
        area: r.area,
        siteId: sb.state.sites[0]?.id ?? null,
        ownerId: null,
        validFrom: r.validFrom ? formatDate(r.validFrom) : null,
        validUntil: r.validUntil ? formatDate(r.validUntil) : "",
        recurrence: r.recurrence,
        legalBasis: r.legalBasis,
      }))
    );

    router.push(`/sandbox?added=${count}`);
  }

  return (
    <div>
      <Link href="/sandbox" className="dash-back">
        {t("detail.back")}
      </Link>

      <div className="detail-card" style={{ marginTop: 16 }}>
        <h1 style={{ fontFamily: "Archivo", fontSize: 23, fontWeight: 800 }}>{t("import.title")}</h1>
        <p className="sec-sub">{t("import.intro")}</p>
      </div>

      {error && <p className="alert-error">{error}</p>}

      {step === "upload" && (
        <div className="detail-card">
          <div className="field-group">
            <label htmlFor="import-file">{t("import.uploadLabel")}</label>
            <input
              id="import-file"
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx"
              className="field-input"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
            />
            <p className="renew-hint">{SANDBOX_RO.importSandboxFileNote}</p>
          </div>
          <div className="form-actions">
            <button type="button" className="btn" onClick={handleUpload} disabled={pending}>
              {pending ? t("import.parsing") : t("import.parseButton")}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setError(null);
                applySheet("registru-exemplu.csv", parseCsv(SAMPLE_IMPORT_CSV));
              }}
            >
              {SANDBOX_RO.importSampleButton}
            </button>
          </div>
          <p className="renew-hint">{SANDBOX_RO.importSampleNote}</p>
        </div>
      )}

      {step === "map" && (
        <div>
          <div className="detail-card">
            <div className="section-h">{t("import.mappingTitle", { fileName: fileName ?? "" })}</div>
            <p className="sec-sub">{t("import.mappingIntro")}</p>

            {headers.map((header) => (
              <div className="map-row" key={header}>
                <span className="mh">{header}</span>
                <select
                  className="field-input"
                  value={mapping[header] ?? ""}
                  onChange={(e) => handleFieldChange(header, e.target.value as ImportField | "")}
                >
                  <option value="">{t("import.fieldNone")}</option>
                  {IMPORT_FIELDS.map((field) => (
                    <option key={field} value={field}>
                      {t(FIELD_LABEL_KEYS[field])}
                      {REQUIRED_IMPORT_FIELDS.includes(field) ? " *" : ""}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="form-actions">
            <button type="button" className="btn" onClick={goToPreview}>
              {t("import.continueToPreview")}
            </button>
            <button type="button" className="btn btn-ghost" onClick={resetToUpload}>
              {t("form.cancel")}
            </button>
          </div>
        </div>
      )}

      {step === "preview" && (
        <div>
          <div className="detail-card">
            <div className="section-h">{t("import.previewTitle")}</div>
            <p className="sec-sub">
              {t("import.previewSummary", { valid: validRows.length, total: preview.length })}
            </p>
          </div>

          <div className="detail-card">
            <div className="import-row head">
              <span>{t("import.field.title")}</span>
              <span>{t("import.field.type")}</span>
              <span>{t("import.field.validUntil")}</span>
              <span>{t("import.field.area")}</span>
              <span>{t("import.previewNotes")}</span>
            </div>
            {preview.map((row) => (
              <div className={"import-row" + (row.errors.length > 0 ? " row-error" : "")} key={row.rowNumber}>
                <span>{row.title || "—"}</span>
                <span>
                  {t(`obligationType.${row.type}`)}
                  {row.typeUnknown && <div className="import-cell-warn">{t("import.warning.unknownType")}</div>}
                </span>
                <span className="mono">
                  {row.validUntil ? formatDate(row.validUntil) : "—"}
                  {!row.validUntil && <div className="import-cell-error">{t("import.error.badDate")}</div>}
                </span>
                <span>{row.area ?? "—"}</span>
                <span>
                  {row.errors.length === 0 ? (
                    <span className="pill p-ok">{t("import.rowOk")}</span>
                  ) : (
                    <span className="pill p-over">{t("import.rowError")}</span>
                  )}
                </span>
              </div>
            ))}
          </div>

          <div className="form-actions">
            <button type="button" className="btn" onClick={handleConfirm} disabled={validRows.length === 0}>
              {t("import.confirm", { count: validRows.length })}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setStep("map")}>
              {t("import.backToMapping")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
