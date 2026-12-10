"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ObligationType } from "@prisma/client";
import { parseDate, parseObligationType, parseRecurrence, MAX_IMPORT_FILE_BYTES } from "@/lib/import/parse";
import { IMPORT_FIELDS, REQUIRED_IMPORT_FIELDS, type ImportField } from "@/lib/import/detect";
import { formatDate } from "@/lib/domain/format";
import { uploadImportAction, confirmImportAction, type UploadResult } from "./actions";
import { createTranslator, type Locale } from "@/lib/i18n";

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
  validFrom: Date | null;
  validUntil: Date | null;
  recurrence: string | null;
  ownerEmail: string | null;
  errors: { field: "title" | "validUntil"; message: string }[];
}

export function ImportClient({ locale }: { locale: Locale }) {
  const t = createTranslator(locale);
  const router = useRouter();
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

    const titleHeader = fieldToHeader.title;
    const typeHeader = fieldToHeader.type;
    const validUntilHeader = fieldToHeader.validUntil;
    const subjectHeader = fieldToHeader.subjectLabel;
    const areaHeader = fieldToHeader.area;
    const recurrenceHeader = fieldToHeader.recurrence;
    const validFromHeader = fieldToHeader.validFrom;
    const ownerHeader = fieldToHeader.ownerEmail;

    return rows.map((raw, idx) => {
      const titleValue = (titleHeader ? raw[titleHeader] : "")?.trim() ?? "";
      const typeRaw = (typeHeader ? raw[typeHeader] : "")?.trim() ?? "";
      const validUntilRaw = (validUntilHeader ? raw[validUntilHeader] : "")?.trim() ?? "";
      const areaValue = (areaHeader ? raw[areaHeader] : "")?.trim() ?? "";
      const recurrenceRaw = (recurrenceHeader ? raw[recurrenceHeader] : "")?.trim() ?? "";
      const validFromRaw = (validFromHeader ? raw[validFromHeader] : "")?.trim() ?? "";
      const ownerRaw = (ownerHeader ? raw[ownerHeader] : "")?.trim() ?? "";
      const subjectValue = ((subjectHeader ? raw[subjectHeader] : "")?.trim() ?? "") || titleValue;

      const type = parseObligationType(typeRaw);
      const validUntil = parseDate(validUntilRaw);

      const errors: PreviewRow["errors"] = [];
      if (!titleValue) errors.push({ field: "title", message: t("import.error.missingTitle") });
      if (!validUntil) errors.push({ field: "validUntil", message: t("import.error.badDate") });

      return {
        rowNumber: idx + 1,
        title: titleValue,
        type,
        typeUnknown: type === ObligationType.CUSTOM,
        subjectLabel: subjectValue,
        area: areaValue || null,
        validFrom: validFromRaw ? parseDate(validFromRaw) : null,
        validUntil,
        recurrence: parseRecurrence(recurrenceRaw),
        ownerEmail: ownerRaw || null,
        errors,
      };
    });
  }, [step, rows, fieldToHeader, t]);

  const validRows = preview.filter((r) => r.errors.length === 0);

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

    const formData = new FormData();
    formData.set("file", file);

    setPending(true);
    const result = await uploadImportAction(formData);
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    applyUpload(file.name, result.data);
  }

  function applyUpload(name: string, data: UploadResult) {
    const initialMapping: Record<string, ImportField | ""> = {};
    for (const h of data.headers) initialMapping[h] = "";
    for (const field of IMPORT_FIELDS) {
      const detectedHeader = data.detected[field];
      if (detectedHeader) initialMapping[detectedHeader] = field;
    }

    setFileName(name);
    setHeaders(data.headers);
    setRows(data.rows);
    setMapping(initialMapping);
    setStep("map");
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

  async function handleConfirm() {
    setError(null);
    if (validRows.length === 0) {
      setError(t("import.error.nothingValid"));
      return;
    }

    setPending(true);
    const result = await confirmImportAction(
      validRows.map((r) => ({
        title: r.title,
        type: r.type,
        subjectLabel: r.subjectLabel,
        area: r.area,
        validFrom: r.validFrom ? formatDate(r.validFrom) : null,
        validUntil: r.validUntil ? formatDate(r.validUntil) : "",
        recurrence: r.recurrence,
        ownerEmail: r.ownerEmail,
      }))
    );
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push(`/dashboard/register?added=${result.count}`);
  }

  return (
    <div>
      <div className="detail-card">
        <h1>{t("import.title")}</h1>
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
          </div>
          <div className="form-actions">
            <button type="button" className="btn" onClick={handleUpload} disabled={pending}>
              {pending ? t("import.parsing") : t("import.parseButton")}
            </button>
          </div>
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
            <button type="button" className="btn" onClick={handleConfirm} disabled={pending || validRows.length === 0}>
              {pending ? t("import.importing") : t("import.confirm", { count: validRows.length })}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setStep("map")} disabled={pending}>
              {t("import.backToMapping")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
