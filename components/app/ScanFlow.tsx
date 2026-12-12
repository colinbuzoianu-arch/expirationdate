"use client";

// The scan flow, three steps on one screen:
//   1. photograph the certificate (the phone's camera opens directly);
//   2. pick the obligation it belongs to — yours and the urgent ones first;
//   3. GED attaches it as evidence, reads the dates off it, and you confirm.
//
// Upload and evidence go through the same storage path and data functions
// as the obligation page; the read/apply/dismiss steps ARE the obligation
// page's actions. Confirming is always a human step: nothing changes a date
// until the person presses "Apply".

import { useMemo, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { Camera, Check, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { evidencePath } from "@/lib/storage/paths";
import { createTranslator, type Locale } from "@/lib/i18n";
import { formatDataDate } from "@/lib/i18n/dates";
import type { ExtractedFields } from "@/lib/ocr/types";
import type { Status } from "@/lib/domain/status";

const MAX_SIZE_BYTES = 20 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
const EVIDENCE_BUCKET = "evidence";
const LIST_LIMIT = 40;

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

export interface ScanCandidate {
  id: string;
  title: string;
  meta: string;
  date: string;
  status: Status;
  mine: boolean;
}

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Phone photos often arrive as "image.jpg" or with no usable name at all. */
function fileNameFor(file: File): string {
  const lower = file.name.toLowerCase();
  if (ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) return file.name;
  if (file.type === "image/jpeg") return `certificat-${Date.now()}.jpg`;
  if (file.type === "image/png") return `certificat-${Date.now()}.png`;
  if (file.type === "image/webp") return `certificat-${Date.now()}.webp`;
  return file.name;
}

type Stage =
  | { name: "pick" }
  | { name: "working"; label: string }
  | { name: "review"; evidenceId: string; fields: ExtractedFields }
  | { name: "attachedOnly"; message: string }
  | { name: "done"; message: string };

export function ScanFlow({
  locale,
  tenantId,
  candidates,
  actions,
  uploadFile,
  obligationHref = (id) => `/dashboard/obligations/${id}`,
}: {
  locale: Locale;
  tenantId: string;
  candidates: ScanCandidate[];
  actions: {
    attach: (
      obligationId: string,
      input: { fileName: string; storagePath: string; sha256: string }
    ) => Promise<Result<{ evidenceId: string }>>;
    read: (evidenceId: string) => Promise<Result<{ data: ExtractedFields }> | { ok: false; error: string; removed?: true }>;
    apply: (evidenceId: string, fields: ExtractedFields) => Promise<Result<object>>;
    dismiss: (evidenceId: string, fields: ExtractedFields) => Promise<Result<object>>;
  };
  /**
   * Stands in for the storage upload — the sandbox, which keeps only the
   * file's name. Returns what the attach step needs, or null on failure.
   */
  uploadFile?: (
    obligationId: string,
    file: File
  ) => Promise<{ fileName: string; storagePath: string; sha256: string } | null>;
  obligationHref?: (id: string) => string;
}) {
  const t = createTranslator(locale);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>({ name: "pick" });

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const list = q
      ? candidates.filter((c) => `${c.title} ${c.meta}`.toLocaleLowerCase().includes(q))
      : candidates;
    return list.slice(0, LIST_LIMIT);
  }, [candidates, query]);

  const chosenCandidate = candidates.find((c) => c.id === chosen) ?? null;

  function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setError(null);
    if (!f) return;
    const name = fileNameFor(f).toLowerCase();
    if (!ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext))) {
      setError(t("detail.evidenceUnsupported"));
      return;
    }
    if (f.size > MAX_SIZE_BYTES) {
      setError(t("detail.evidenceTooLarge"));
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
  }

  function reset() {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setChosen(null);
    setQuery("");
    setError(null);
    setStage({ name: "pick" });
  }

  async function run() {
    if (!file || !chosen) return;
    setError(null);
    setStage({ name: "working", label: t("scan.uploading") });

    let uploaded: { fileName: string; storagePath: string; sha256: string } | null;
    if (uploadFile) {
      uploaded = await uploadFile(chosen, file);
    } else {
      const fileName = fileNameFor(file);
      const storagePath = evidencePath(tenantId, chosen, crypto.randomUUID(), fileName);
      const sha256 = await sha256Hex(file);
      const { error: uploadError } = await createClient()
        .storage.from(EVIDENCE_BUCKET)
        .upload(storagePath, file, { contentType: file.type || undefined });
      uploaded = uploadError ? null : { fileName, storagePath, sha256 };
    }
    if (!uploaded) {
      setStage({ name: "pick" });
      setError(t("detail.evidenceUploadFailed"));
      return;
    }

    const attached = await actions.attach(chosen, uploaded);
    if (!attached.ok) {
      setStage({ name: "pick" });
      setError(attached.error);
      return;
    }

    setStage({ name: "working", label: t("ocr.reading") });
    const read = await actions.read(attached.evidenceId);
    if (!read.ok) {
      // A medical document was refused and deleted: say only that.
      if ("removed" in read && read.removed) {
        setStage({ name: "attachedOnly", message: read.error });
        return;
      }
      // Otherwise the certificate is safely attached; only the date read failed.
      setStage({ name: "attachedOnly", message: `${t("scan.attachedNoRead")} ${read.error}` });
      return;
    }
    if (!read.data.validUntil && !read.data.issuedOn) {
      setStage({ name: "attachedOnly", message: `${t("scan.attachedNoRead")} ${t("ocr.noDatesFound")}` });
      return;
    }
    setStage({ name: "review", evidenceId: attached.evidenceId, fields: read.data });
  }

  async function decide(apply: boolean) {
    if (stage.name !== "review") return;
    const { evidenceId, fields } = stage;
    setStage({ name: "working", label: apply ? t("ocr.applying") : t("scan.uploading") });
    const result = apply ? await actions.apply(evidenceId, fields) : await actions.dismiss(evidenceId, fields);
    if (!result.ok) {
      setStage({ name: "review", evidenceId, fields });
      setError(result.error);
      return;
    }
    setStage({ name: "done", message: apply ? t("ocr.applySuccess") : t("scan.keptDate") });
  }

  const chosenHref = chosen ? obligationHref(chosen) : "#";
  const fmt = (iso: string | null) => (iso ? formatDataDate(new Date(`${iso}T00:00:00Z`), locale) : "—");

  if (stage.name === "done" || stage.name === "attachedOnly") {
    return (
      <section className="card">
        <div className="card-body scan-done">
          <span className={`scan-done-ic${stage.name === "done" ? "" : " warn"}`} aria-hidden="true">
            <Check size={22} strokeWidth={2} />
          </span>
          <p role="status">{stage.message}</p>
          <div className="scan-actions">
            <Link href={chosenHref} className="btn btn-sm btn-ghost">
              {t("scan.openObligation")}
            </Link>
            <button type="button" className="btn btn-sm" onClick={reset}>
              {t("scan.again")}
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (stage.name === "review") {
    const f = stage.fields;
    return (
      <section className="card">
        <div className="card-h">
          <h2>{t("ocr.resultTitle")}</h2>
          <span className="meta">{chosenCandidate?.title}</span>
        </div>
        <div className="card-body scan-review">
          <dl className="scan-fields">
            <dt>{t("ocr.fieldValidUntil")}</dt>
            <dd className="mono big">{fmt(f.validUntil)}</dd>
            <dt>{t("ocr.fieldIssuedOn")}</dt>
            <dd className="mono">{fmt(f.issuedOn)}</dd>
            {f.issuer && (
              <>
                <dt>{t("ocr.fieldIssuer")}</dt>
                <dd>{f.issuer}</dd>
              </>
            )}
          </dl>
          <p className="scan-conf">
            {t("scan.confidence", {
              level: t(
                f.confidence === "high" ? "ocr.confidenceHigh" : f.confidence === "medium" ? "ocr.confidenceMedium" : "ocr.confidenceLow"
              ),
            })}
          </p>
          {f.confidence === "low" && <p className="alert-error">{t("ocr.lowConfidenceWarning")}</p>}
          {error && <p className="alert-error">{error}</p>}
          <div className="scan-actions">
            <button type="button" className="btn btn-sm" onClick={() => decide(true)}>
              {t("ocr.apply")}
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => decide(false)}>
              {t("scan.keepDate")}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const working = stage.name === "working";

  return (
    <>
      <section className="card">
        <div className="card-h">
          <h2>{t("scan.step1")}</h2>
        </div>
        <div className="card-body scan-photo">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={t("scan.previewAlt")} className="scan-preview" />
          ) : file ? (
            <p className="scan-file">{file.name}</p>
          ) : null}
          <label className={`btn ${file ? "btn-ghost" : ""} scan-camera`}>
            <Camera size={20} strokeWidth={1.8} aria-hidden="true" />
            {file ? t("scan.retake") : t("scan.takePhoto")}
            <input
              type="file"
              accept="image/*,.pdf"
              capture="environment"
              onChange={onPhoto}
              className="sr-only"
              disabled={working}
            />
          </label>
          <p className="no-health">{t("evidence.noHealthData")}</p>
        </div>
      </section>

      <section className="card">
        <div className="card-h">
          <h2>{t("scan.step2")}</h2>
          {chosenCandidate && <span className="meta">{chosenCandidate.title}</span>}
        </div>
        <div className="scan-search">
          <Search size={16} strokeWidth={1.8} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search.placeholder")}
            aria-label={t("search.placeholder")}
            className="field-input"
          />
        </div>
        <ul className="scan-list" role="radiogroup" aria-label={t("scan.step2")}>
          {filtered.map((c) => (
            <li key={c.id}>
              <label className={`scan-opt${chosen === c.id ? " on" : ""}`}>
                <input
                  type="radio"
                  name="obligation"
                  value={c.id}
                  checked={chosen === c.id}
                  onChange={() => setChosen(c.id)}
                  disabled={working}
                />
                <span className="scan-opt-body">
                  <span className="scan-opt-nm">{c.title}</span>
                  <span className="scan-opt-sub">{[c.meta, c.date].filter(Boolean).join(" · ")}</span>
                </span>
                <span className={`scan-dot d-${c.status}`} aria-hidden="true" />
              </label>
            </li>
          ))}
        </ul>
      </section>

      {error && <p className="alert-error">{error}</p>}

      <div className="scan-go">
        <button type="button" className="btn" disabled={!file || !chosen || working} onClick={run}>
          {working ? stage.label : t("scan.go")}
        </button>
      </div>
    </>
  );
}
