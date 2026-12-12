"use client";

// Mirror of app/dashboard/inspection: the same readiness panel and the same
// pack, built here in the browser by the product's own builder
// (lib/export/inspection.ts). The audit report goes in as HTML instead of
// PDF, and each evidence file as a short placeholder, since the sandbox never
// holds real files.

import Link from "next/link";
import { useState } from "react";
import { Download } from "lucide-react";
import { useSandbox, can } from "@/lib/sandbox/store";
import { deriveStatus } from "@/lib/domain/status";
import { buildRegisterCsv } from "@/lib/export/csv";
import { buildInspectionPack, computeReadiness } from "@/lib/export/inspection";
import { buildSandboxReportHtml } from "@/lib/sandbox/inspection";
import { PageHeader } from "@/components/app/PageHeader";
import { InspectionPanel } from "@/components/app/InspectionPanel";

export function InspectionView() {
  const sb = useSandbox();
  const { t, s, locale, state, rows, statusOf, memberLabel } = sb;
  const [busy, setBusy] = useState(false);

  if (!can(state.role, "audit.export")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{s.viewerBlocked}</p>
        <Link href={sb.href("/register")} className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
  const readiness = computeReadiness(
    state.obligations.map((o) => ({
      title: o.title,
      subjectLabel: o.subjectLabel,
      validUntil: day(o.validUntil),
      status: statusOf(o),
      evidenceCount: o.evidence.length,
    }))
  );

  function onDownload() {
    setBusy(true);
    // A beat, so "Preparing…" is seen as it is in the product.
    window.setTimeout(() => {
      const now = new Date();
      const registerCsv = buildRegisterCsv(
        rows.map((row) => ({
          title: row.title,
          type: row.type,
          subjectLabel: row.subjectLabel,
          area: row.area,
          ownerLabel: row.ownerLabel,
          legalBasis: row.legalBasis,
          validFrom: row.validFrom,
          validUntil: row.validUntil,
          status: deriveStatus(row.validUntil, now, state.tenant.expiringSoonDays),
          recurrence: row.recurrence,
          catalogueId: null,
        }))
      );
      const report = buildSandboxReportHtml({
        labels: {
          title: s.exportTitle,
          company: s.exportCompany,
          generatedOn: s.exportGeneratedOn,
          totals: s.exportTotals,
          legalBasis: s.exportLegalBasis,
          evidence: s.exportEvidenceRef,
          noEvidence: s.exportNoEvidence,
          status: s.exportStatus,
          colObligation: t("table.obligation"),
          colValidUntil: t("table.validUntil"),
          colStatus: t("table.status"),
          colArea: t("table.area"),
          colOwner: t("detail.fieldOwner"),
          auditTitle: t("detail.auditTitle"),
          auditEmpty: t("detail.auditEmpty"),
          lang: locale,
        },
        tenantName: state.tenant.name,
        today: now.toISOString().slice(0, 10),
        obligations: state.obligations,
        statusOf,
        ownerOf: (o) => memberLabel(o.ownerId),
      });
      const { zip, fileName } = buildInspectionPack({
        locale,
        tenantName: state.tenant.name,
        now,
        registerCsv,
        report: { bytes: report, extension: "html" },
        placeholder: s.packPlaceholder,
        obligations: state.obligations.map((o) => ({
          title: o.title,
          subjectLabel: o.subjectLabel,
          validUntil: day(o.validUntil),
          status: statusOf(o),
          evidence: o.evidence.map((e) => ({
            fileName: e.fileName,
            uploadedAt: day(e.uploadedAt.slice(0, 10)),
            sha256: e.sha256,
            bytes: null,
          })),
        })),
      });
      const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      setBusy(false);
    }, 700);
  }

  return (
    <>
      <PageHeader title={t("inspection.title")} searchPlaceholder="" />
      <p className="pg-intro">{t("inspection.intro")}</p>
      <InspectionPanel
        locale={locale}
        readiness={readiness}
        download={
          <button type="button" className="btn insp-btn" onClick={onDownload} aria-busy={busy} disabled={busy}>
            <Download size={18} aria-hidden="true" />
            {busy ? t("inspection.preparing") : t("inspection.download")}
          </button>
        }
        singleFiles={<Link href={sb.href("/export")}>{t("export.pdf")}</Link>}
      />
    </>
  );
}
