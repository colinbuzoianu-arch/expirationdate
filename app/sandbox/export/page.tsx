"use client";

// The audit export. The real route streams a PDF built with
// @react-pdf/renderer (lib/export/pdf.tsx); here the same report is laid out
// as a printable page, so a visitor can hit Print and get the identical
// artefact as a PDF without a server round-trip. Same sections, same order
// as the real document: header, register summary, register table, audit
// trail grouped by obligation.

import Link from "next/link";
import { useMemo } from "react";
import { useSandbox, can, type Status } from "@/lib/sandbox/store";
import { t, SANDBOX_RO } from "@/lib/sandbox/t";

const STATUS_LABEL: Record<Status, string> = {
  valid: "VALABIL",
  soon: "EXPIRĂ CURÂND",
  overdue: "RESTANT",
};

const statusClass: Record<Status, string> = {
  valid: "ex-ok",
  soon: "ex-soon",
  overdue: "ex-over",
};

export default function SandboxExportPage() {
  const sb = useSandbox();
  const { state, statusOf, memberLabel } = sb;

  const rows = useMemo(
    () => [...state.obligations].sort((a, b) => a.validUntil.localeCompare(b.validUntil)),
    [state.obligations]
  );

  const counts = useMemo(() => {
    const c = { valid: 0, soon: 0, overdue: 0 };
    for (const o of state.obligations) c[statusOf(o)] += 1;
    return c;
  }, [state.obligations, statusOf]);

  if (!can(state.role, "audit.export")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{SANDBOX_RO.viewerBlocked}</p>
        <Link href="/sandbox" className="btn btn-ghost">
          {SANDBOX_RO.exportBackToRegister}
        </Link>
      </div>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const withAudit = rows.filter((o) => o.audit.length > 0);

  return (
    <div>
      <div className="no-print">
        <Link href="/sandbox" className="dash-back">
          {SANDBOX_RO.exportBackToRegister}
        </Link>
        <div className="detail-card" style={{ marginTop: 16 }}>
          <div className="section-h">{SANDBOX_RO.exportTitle}</div>
          <p className="sec-sub">{SANDBOX_RO.exportIntro}</p>
          <div className="form-actions">
            <button type="button" className="btn" onClick={() => window.print()}>
              {SANDBOX_RO.exportPrint}
            </button>
          </div>
        </div>
      </div>

      <div className="audit-report">
        <div className="ar-head">
          <div>
            <h1>{SANDBOX_RO.exportTitle}</h1>
            <p className="ar-sub">
              {SANDBOX_RO.exportCompany}: <b>{state.tenant.name}</b>
            </p>
          </div>
          <div className="ar-meta mono">
            <div>
              {SANDBOX_RO.exportGeneratedOn} {today}
            </div>
            <div>GED — getexpirationdate.com</div>
          </div>
        </div>

        <div className="ar-summary">
          <span>
            {SANDBOX_RO.exportTotals}: <b>{rows.length}</b>
          </span>
          <span className="ex-ok">
            {t("status.valid")}: <b>{counts.valid}</b>
          </span>
          <span className="ex-soon">
            {STATUS_LABEL.soon}: <b>{counts.soon}</b>
          </span>
          <span className="ex-over">
            {t("status.overdue")}: <b>{counts.overdue}</b>
          </span>
        </div>

        <h2 className="ar-section">{t("nav.title")}</h2>
        <div className="ar-table-wrap">
        <table className="ar-table">
          <thead>
            <tr>
              <th>{t("table.obligation")}</th>
              <th>{SANDBOX_RO.exportLegalBasis}</th>
              <th>{t("table.validUntil")}</th>
              <th>{t("table.status")}</th>
              <th>{t("table.area")}</th>
              <th>{t("detail.fieldOwner")}</th>
              <th>{SANDBOX_RO.exportEvidenceRef}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => {
              const s = statusOf(o);
              return (
                <tr key={o.id}>
                  <td>
                    {o.title}
                    <div className="ar-sub2">{o.subjectLabel}</div>
                  </td>
                  <td>{o.legalBasis ?? "—"}</td>
                  <td className="mono">{o.validUntil}</td>
                  <td className={statusClass[s]}>
                    <b>{STATUS_LABEL[s]}</b>
                  </td>
                  <td>{o.area ?? "—"}</td>
                  <td>{memberLabel(o.ownerId) ?? "—"}</td>
                  <td className="mono ar-ev">
                    {o.evidence.length === 0
                      ? SANDBOX_RO.exportNoEvidence
                      : o.evidence.map((e) => (
                          <div key={e.id}>
                            {e.fileName} · {e.sha256.slice(0, 12)}
                          </div>
                        ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>

        <h2 className="ar-section">{t("detail.auditTitle")}</h2>
        {withAudit.length === 0 ? (
          <p className="ar-sub">{t("detail.auditEmpty")}</p>
        ) : (
          withAudit.map((o) => (
            <div className="ar-audit-group" key={o.id}>
              <div className="ar-audit-title">{o.title}</div>
              {[...o.audit]
                .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
                .map((entry) => (
                  <div className="ar-audit-row mono" key={entry.id}>
                    {entry.createdAt} · {entry.actor} · {entry.summary}
                  </div>
                ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
