"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  extractCertificateAction,
  applyCertificateExtractionAction,
  dismissCertificateExtractionAction,
} from "./actions";
import type { ExtractedFields } from "@/lib/ocr/types";
import { createTranslator, type Locale } from "@/lib/i18n";

const CONFIDENCE_DOT: Record<ExtractedFields["confidence"], string> = {
  high: "sdot s-valid",
  medium: "sdot s-soon",
  low: "sdot s-over",
};

export function CertificateRead({
  evidenceId,
  isDemo,
  locale,
}: {
  evidenceId: string;
  isDemo: boolean;
  locale: Locale;
}) {
  const t = createTranslator(locale);
  const CONFIDENCE_LABEL: Record<ExtractedFields["confidence"], string> = {
    high: t("ocr.confidenceHigh"),
    medium: t("ocr.confidenceMedium"),
    low: t("ocr.confidenceLow"),
  };
  const router = useRouter();
  const [fields, setFields] = useState<ExtractedFields | null>(null);
  const [pending, setPending] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  async function handleRead() {
    setPending(true);
    setError(null);
    const result = await extractCertificateAction(evidenceId);
    setPending(false);

    if (!result.ok) {
      // A medical document was deleted: reload the page so it leaves the
      // evidence list, carrying the explanation along (the page shows ?error=).
      if ("removed" in result && result.removed) {
        router.replace(`?error=${encodeURIComponent(result.error)}`);
        router.refresh();
        return;
      }
      setError(result.error);
      return;
    }
    setFields(result.data);
  }

  async function handleApply() {
    if (!fields) return;
    setApplying(true);
    setError(null);
    const result = await applyCertificateExtractionAction(evidenceId, fields);
    setApplying(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    setApplied(true);
    router.refresh();
  }

  async function handleDismiss() {
    if (!fields) return;
    setApplying(true);
    setError(null);
    const result = await dismissCertificateExtractionAction(evidenceId, fields);
    setApplying(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    setFields(null);
    router.refresh();
  }

  if (applied) {
    return <p className="alert-info">{t("ocr.applySuccess")}</p>;
  }

  if (!fields) {
    return (
      <div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={handleRead}
          disabled={pending || isDemo}
          title={isDemo ? t("ocr.demoTooltip") : undefined}
        >
          {pending ? t("ocr.reading") : t("ocr.readButton")}
        </button>
        {error && (
          <p className="alert-error" style={{ marginTop: 10 }}>
            {error}
          </p>
        )}
      </div>
    );
  }

  const hasNoDates = !fields.validUntil && !fields.issuedOn;

  return (
    <div className="detail-card" style={{ marginTop: 12 }}>
      <div className="section-h">{t("ocr.resultTitle")}</div>

      {error && <p className="alert-error">{error}</p>}

      {hasNoDates ? (
        <p className="alert-info">{t("ocr.noDatesFound")}</p>
      ) : (
        <dl className="detail-fields">
          {fields.validUntil && (
            <div>
              <dt>{t("ocr.fieldValidUntil")}</dt>
              <dd className="mono">{fields.validUntil}</dd>
            </div>
          )}
          {fields.issuedOn && (
            <div>
              <dt>{t("ocr.fieldIssuedOn")}</dt>
              <dd className="mono">{fields.issuedOn}</dd>
            </div>
          )}
          {fields.issuer && (
            <div>
              <dt>{t("ocr.fieldIssuer")}</dt>
              <dd>{fields.issuer}</dd>
            </div>
          )}
          {fields.referenceNumber && (
            <div>
              <dt>{t("ocr.fieldReference")}</dt>
              <dd className="mono">{fields.referenceNumber}</dd>
            </div>
          )}
        </dl>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
        <span className={CONFIDENCE_DOT[fields.confidence]}></span>
        <span className="ef">{CONFIDENCE_LABEL[fields.confidence]}</span>
      </div>

      {fields.confidence === "low" && (
        <p className="renew-hint" style={{ color: "var(--overdue)" }}>
          {t("ocr.lowConfidenceWarning")}
        </p>
      )}

      {fields.rawExcerpt && <p className="renew-hint mono">&ldquo;{fields.rawExcerpt}&rdquo;</p>}

      <div className="form-actions">
        {!hasNoDates && (
          <button type="button" className="btn" onClick={handleApply} disabled={applying || !fields.validUntil}>
            {applying ? t("ocr.applying") : t("ocr.apply")}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={handleDismiss} disabled={applying}>
          {t("ocr.dismiss")}
        </button>
      </div>
    </div>
  );
}
