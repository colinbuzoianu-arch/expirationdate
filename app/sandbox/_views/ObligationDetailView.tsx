"use client";

// Mirror of app/dashboard/obligations/[id]/page.tsx. Everything the real
// detail screen offers is here and live: renew, evidence, the certificate
// reader, the document generator, the audit trail and the alert history.

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { recurrenceLabel } from "@/lib/domain/recurrence";
import { useSandbox, can, daysUntil, nextCycle, type Status } from "@/lib/sandbox/store";
import { buildSandboxDocument, looksMedical, sandboxTemplates, simulateCertificateRead } from "@/lib/sandbox/documents";

const pillClass: Record<Status, string> = {
  valid: "pill p-ok",
  soon: "pill p-soon",
  overdue: "pill p-over",
};

export function ObligationDetailView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const sb = useSandbox();
  const { state, statusOf, siteName, memberLabel, locale, t, s, base, href } = sb;
  const country = state.tenant.country;

  const [explicitDate, setExplicitDate] = useState("");
  const [reading, setReading] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<
    (ReturnType<typeof simulateCertificateRead> & { evidenceId: string }) | null
  >(null);
  const [draft, setDraft] = useState<{ title: string; legalBasis: string; body: string } | null>(null);
  const [templateType, setTemplateType] = useState(sandboxTemplates(country)[0]?.type ?? "");
  const [notice, setNotice] = useState<string | null>(null);
  const [medicalError, setMedicalError] = useState<string | null>(null);

  const o = sb.obligation(id);

  if (!o) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p>{t("error.notFound")}</p>
        <Link href={href("/register")} className="btn btn-ghost" style={{ marginTop: 16, display: "inline-block" }}>
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  const canEdit = can(state.role, "obligation.update");
  const canDelete = can(state.role, "obligation.delete");
  const canGenerate = can(state.role, "obligation.create");
  const templates = sandboxTemplates(country);

  const st = statusOf(o);
  const note =
    st === "overdue"
      ? t("status.overdue")
      : st === "soon"
      ? t("status.soon", { days: Math.max(0, daysUntil(o.validUntil)) })
      : t("status.valid");

  function onRenew() {
    if (!o!.recurrence && !explicitDate) return;
    sb.renewObligation(o!.id, explicitDate || undefined);
    setExplicitDate("");
  }

  function onDelete() {
    if (window.confirm(s.deleteConfirm)) {
      sb.deleteObligation(o!.id);
      router.push(base);
    }
  }

  function onPickEvidence(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) sb.addEvidence(o!.id, file.name);
    e.target.value = "";
  }

  function onRead(evidenceId: string) {
    setReading(evidenceId);
    // A short delay on purpose: the real read is a model call that takes a
    // couple of seconds, and the button's loading state is part of the UI
    // being demonstrated.
    window.setTimeout(() => {
      const ev = o!.evidence.find((e) => e.id === evidenceId);
      if (ev && looksMedical(ev.fileName)) {
        // Same as the product: refuse, delete the file, say why.
        sb.removeMedicalEvidence(o!.id, evidenceId);
        setExtraction(null);
        setMedicalError(t("ocr.medicalRemoved"));
      } else {
        setMedicalError(null);
        setExtraction({ ...simulateCertificateRead(o!, country), evidenceId });
      }
      setReading(null);
    }, 900);
  }

  function onGenerate() {
    const tpl = templates.find((x) => x.type === templateType);
    if (!tpl) return;
    setDraft(buildSandboxDocument(o!, tpl, locale));
  }

  function onSaveDraft() {
    const tpl = templates.find((x) => x.type === templateType);
    if (!draft || !tpl) return;
    sb.saveDocument(o!.id, draft, tpl.reviewRecurrence);
    setDraft(null);
    setNotice(t("documents.saveSuccess"));
  }

  function downloadDoc(title: string, body: string) {
    const blob = new Blob([body], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 60)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <Link href={href("/register")} className="dash-back">
        {t("detail.back")}
      </Link>

      {medicalError && (
        <p className="alert-error" style={{ marginTop: 16 }}>
          {medicalError}
        </p>
      )}
      {notice && (
        <p className="alert-info" style={{ marginTop: 16 }}>
          {notice}
        </p>
      )}

      <div className="detail-card" style={{ marginTop: 16 }}>
        <div className="detail-head">
          <div>
            <h1>{o.title}</h1>
            <div className="sub">{o.subjectLabel}</div>
          </div>
          <div className="detail-actions">
            <span className={pillClass[st]}>{note}</span>
            {o.subjectType !== "PERSON" && (
              <Link href={href(`/tags?id=${o.id}`)} className="btn btn-ghost">
                {t("tags.button")}
              </Link>
            )}
            {canEdit && (
              <Link href={href(`/obligations/${o.id}/edit`)} className="btn btn-ghost">
                {t("detail.edit")}
              </Link>
            )}
            {canDelete && (
              <button type="button" onClick={onDelete} className="btn btn-ghost">
                {s.deleteObligation}
              </button>
            )}
          </div>
        </div>

        <dl className="detail-fields">
          <div>
            <dt>{t("detail.fieldType")}</dt>
            <dd>{t(`obligationType.${o.type}`)}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldSubjectType")}</dt>
            <dd>{t(`subjectType.${o.subjectType}`)}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldArea")}</dt>
            <dd>{o.area ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldSite")}</dt>
            <dd>{siteName(o.siteId) ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldOwner")}</dt>
            <dd>{memberLabel(o.ownerId) ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldRecurrence")}</dt>
            <dd>{recurrenceLabel(o.recurrence, t)}</dd>
          </div>
          {o.legalBasis && (
            <div>
              <dt>{t("documents.legalBasisLabel")}</dt>
              <dd>{o.legalBasis}</dd>
            </div>
          )}
          {o.issuedOn && (
            <div>
              <dt>{t("detail.fieldIssuedOn")}</dt>
              <dd className="mono">{o.issuedOn}</dd>
            </div>
          )}
          {o.validFrom && (
            <div>
              <dt>{t("detail.fieldValidFrom")}</dt>
              <dd className="mono">{o.validFrom}</dd>
            </div>
          )}
          <div>
            <dt>{t("detail.fieldValidUntil")}</dt>
            <dd className="mono">{o.validUntil}</dd>
          </div>
        </dl>

        {canEdit && (
          <div style={{ marginTop: 24 }}>
            {o.recurrence ? (
              <div>
                <button type="button" onClick={onRenew} className="btn">
                  {t("detail.renew")}
                </button>
                <p className="renew-hint">
                  {t("detail.renewHint", { date: nextCycle(o.validUntil, o.recurrence) })}
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <input
                  type="date"
                  value={explicitDate}
                  onChange={(e) => setExplicitDate(e.target.value)}
                  className="field-input mono"
                  style={{ maxWidth: 180 }}
                  aria-label={t("detail.fieldValidUntil")}
                />
                <button type="button" onClick={onRenew} className="btn" disabled={!explicitDate}>
                  {t("detail.renew")}
                </button>
                <span className="renew-hint" style={{ marginTop: 0 }}>
                  {t("detail.renewPickDate")}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* --- evidence + certificate reader --- */}
      <div className="detail-card">
        <div className="section-h" id="evidence">{t("detail.evidenceTitle")}</div>
        {o.evidence.length === 0 ? (
          <p className="empty-filter" style={{ padding: 0 }}>
            {t("detail.evidenceEmpty")}
          </p>
        ) : (
          o.evidence.map((e) => (
            <div key={e.id}>
              <div className="evidence-row">
                <div>
                  <span>{e.fileName}</span>
                  <br />
                  <span className="ef">
                    {e.uploadedAt} · {e.sha256.slice(0, 12)}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onRead(e.id)}
                  disabled={reading === e.id}
                >
                  {reading === e.id ? t("ocr.reading") : t("ocr.readButton")}
                </button>
              </div>

              {extraction?.evidenceId === e.id && (
                <div className="ocr-result">
                  <div className="section-h" style={{ fontSize: 14 }}>
                    {t("ocr.resultTitle")}
                  </div>
                  <dl className="detail-fields">
                    <div>
                      <dt>{t("ocr.fieldValidUntil")}</dt>
                      <dd className="mono">{extraction.validUntil}</dd>
                    </div>
                    {extraction.issuedOn && (
                      <div>
                        <dt>{t("ocr.fieldIssuedOn")}</dt>
                        <dd className="mono">{extraction.issuedOn}</dd>
                      </div>
                    )}
                    <div>
                      <dt>{t("ocr.fieldIssuer")}</dt>
                      <dd>{extraction.issuer}</dd>
                    </div>
                    <div>
                      <dt>{t("ocr.fieldReference")}</dt>
                      <dd className="mono">{extraction.reference}</dd>
                    </div>
                  </dl>
                  <p className="renew-hint">
                    {t("ocr.confidenceHigh")} · {s.ocrSandboxNote}
                  </p>
                  <div className="form-actions">
                    {canEdit && (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          sb.applyExtraction(o.id, e.id, extraction.validUntil);
                          setExtraction(null);
                          setNotice(t("ocr.applySuccess"));
                        }}
                      >
                        {t("ocr.apply")}
                      </button>
                    )}
                    <button type="button" className="btn btn-ghost" onClick={() => setExtraction(null)}>
                      {t("ocr.dismiss")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}

        {canEdit && (
          <div style={{ marginTop: 16 }}>
            <label htmlFor="evidence" className="sandbox-file-label">
              {s.evidencePickFile}
            </label>
            <input
              id="evidence"
              type="file"
              onChange={onPickEvidence}
              className="field-input"
              style={{ marginTop: 6, maxWidth: 420 }}
            />
            <p className="renew-hint">{s.evidenceSandboxNote}</p>
            <p className="no-health">{t("evidence.noHealthData")}</p>
            <p className="renew-hint">{s.medicalSandboxHint}</p>
          </div>
        )}
      </div>

      {/* --- generated documents --- */}
      <div className="detail-card">
        <div className="section-h">{t("documents.sectionTitle")}</div>
        {o.documents.length === 0 ? (
          <p className="empty-filter" style={{ padding: 0 }}>
            {t("documents.empty")}
          </p>
        ) : (
          o.documents.map((d) => (
            <div className="evidence-row" key={d.id}>
              <div>
                <span>{d.title}</span>
                <br />
                <span className="ef">
                  {d.createdAt} · {t("documents.legalBasisLabel")}: {d.legalBasis}
                </span>
                {d.reviewTitle && d.reviewDue && (
                  <>
                    <br />
                    <span className="ef">
                      {t("documents.reviewLink", { title: d.reviewTitle, date: d.reviewDue })}
                    </span>
                  </>
                )}
              </div>
              <button type="button" className="btn btn-ghost" onClick={() => downloadDoc(d.title, d.body)}>
                {t("documents.download")}
              </button>
            </div>
          ))
        )}

        {canGenerate && !draft && (
          <div style={{ marginTop: 16 }}>
            <label htmlFor="template">{t("documents.selectTitle")}</label>
            <div style={{ display: "flex", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
              <select
                id="template"
                value={templateType}
                onChange={(e) => setTemplateType(e.target.value as typeof templateType)}
                className="field-input"
                style={{ maxWidth: 320 }}
              >
                {templates.map((tpl) => (
                  <option key={tpl.type} value={tpl.type}>
                    {tpl.label}
                  </option>
                ))}
              </select>
              <button type="button" className="btn" onClick={onGenerate}>
                {t("documents.generate")}
              </button>
            </div>
          </div>
        )}

        {draft && (
          <div style={{ marginTop: 16 }}>
            <div className="draftbar">{s.draftBadge}</div>
            <pre className="doc-draft">{draft.body}</pre>
            <div className="form-actions">
              <button type="button" className="btn" onClick={onSaveDraft}>
                {t("documents.saveTracking")}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
                {t("documents.discard")}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* --- audit log --- */}
      <div className="detail-card">
        <div className="section-h">{t("detail.auditTitle")}</div>
        {o.audit.length === 0 ? (
          <p className="empty-filter" style={{ padding: 0 }}>
            {t("detail.auditEmpty")}
          </p>
        ) : (
          [...o.audit]
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((entry) => (
              <div className="audit-row" key={entry.id}>
                {entry.createdAt} · <span className="actor">{entry.actor}</span> · {entry.summary}
              </div>
            ))
        )}
      </div>

      {/* --- alert history --- */}
      <div className="detail-card">
        <div className="section-h">{t("detail.alertHistoryTitle")}</div>
        {o.alerts.length === 0 ? (
          <p className="empty-filter" style={{ padding: 0 }}>
            {t("detail.alertHistoryEmpty")}
          </p>
        ) : (
          [...o.alerts]
            .sort((a, b) => b.sentAt.localeCompare(a.sentAt))
            .map((entry) => (
              <div className="audit-row" key={entry.id}>
                {entry.sentAt} · <span className="mono">{entry.type}</span> · {entry.sentTo}
              </div>
            ))
        )}
      </div>
    </div>
  );
}
