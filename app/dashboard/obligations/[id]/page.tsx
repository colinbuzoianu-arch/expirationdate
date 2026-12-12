import { notFound } from "next/navigation";
import Link from "next/link";
import { requireCtx } from "@/lib/auth/session";
import { getObligation } from "@/lib/data/obligations";
import { listAuditLog } from "@/lib/data/audit";
import { listAlertLogForObligation } from "@/lib/data/alerts";
import { listGeneratedDocumentsForObligation } from "@/lib/data/documents";
import { getTenant } from "@/lib/data/tenants";
import { getTemplatesForCountry } from "@/lib/documents/templates";
import { summarizeAudit } from "@/lib/domain/auditSummary";
import { NotFoundError } from "@/lib/errors";
import { formatDate, formatDateTime } from "@/lib/domain/format";
import { nextCycle, recurrenceLabel } from "@/lib/domain/recurrence";
import { renewObligationAction } from "@/app/dashboard/actions";
import { hasPermission } from "@/lib/auth/rbac";
import { createTranslator } from "@/lib/i18n";
import type { Status } from "@/lib/domain/status";
import { EvidenceUpload } from "./EvidenceUpload";
import { EvidenceViewer } from "./EvidenceViewer";
import { CertificateRead } from "./CertificateRead";
import { GenerateDocument } from "./GenerateDocument";

export const dynamic = "force-dynamic";

const pillClass: Record<Status, string> = {
  valid: "pill p-ok",
  soon: "pill p-soon",
  overdue: "pill p-over",
};

export default async function ObligationDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  let obligation;
  try {
    obligation = await getObligation(ctx, params.id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }

  const auditLog = await listAuditLog(ctx, { entity: "Obligation", entityId: params.id });
  const alertLog = await listAlertLogForObligation(ctx, params.id);
  const generatedDocuments = await listGeneratedDocumentsForObligation(ctx, params.id);
  const tenant = await getTenant(ctx);
  const documentTemplates = getTemplatesForCountry(tenant.country);
  const canEdit = hasPermission(ctx, "obligation.update");
  const canGenerate = hasPermission(ctx, "obligation.create");

  const note =
    obligation.status === "overdue"
      ? t("status.overdue")
      : obligation.status === "soon"
      ? t("status.soon", { days: Math.max(0, Math.ceil((obligation.validUntil.getTime() - Date.now()) / 86_400_000)) })
      : t("status.valid");

  return (
    <div>
      <Link href="/dashboard/register" className="dash-back">
        {t("detail.back")}
      </Link>

      {searchParams.error && <p className="alert-error" style={{ marginTop: 16 }}>{searchParams.error}</p>}

      <div className="detail-card" style={{ marginTop: 16 }}>
        <div className="detail-head">
          <div>
            <h1>{obligation.title}</h1>
            <div className="sub">{obligation.subjectLabel}</div>
          </div>
          <div className="detail-actions">
            <span className={pillClass[obligation.status]}>{note}</span>
            {obligation.subjectType !== "PERSON" && (
              <Link href={`/dashboard/tags?id=${obligation.id}`} className="btn btn-ghost">
                {t("tags.button")}
              </Link>
            )}
            {canEdit && (
              <Link href={`/dashboard/obligations/${obligation.id}/edit`} className="btn btn-ghost">
                {t("detail.edit")}
              </Link>
            )}
          </div>
        </div>

        <dl className="detail-fields">
          <div>
            <dt>{t("detail.fieldType")}</dt>
            <dd>{t(`obligationType.${obligation.type}`)}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldSubjectType")}</dt>
            <dd>{t(`subjectType.${obligation.subjectType}`)}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldArea")}</dt>
            <dd>{obligation.area ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldSite")}</dt>
            <dd>{obligation.site?.name ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldOwner")}</dt>
            <dd>{obligation.owner?.name ?? obligation.owner?.email ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldRecurrence")}</dt>
            <dd>{recurrenceLabel(obligation.recurrence, t)}</dd>
          </div>
          {obligation.issuedOn && (
            <div>
              <dt>{t("detail.fieldIssuedOn")}</dt>
              <dd className="mono">{formatDate(obligation.issuedOn)}</dd>
            </div>
          )}
          {obligation.validFrom && (
            <div>
              <dt>{t("detail.fieldValidFrom")}</dt>
              <dd className="mono">{formatDate(obligation.validFrom)}</dd>
            </div>
          )}
          <div>
            <dt>{t("detail.fieldValidUntil")}</dt>
            <dd className="mono">{formatDate(obligation.validUntil)}</dd>
          </div>
        </dl>

        {canEdit && (
        <div style={{ marginTop: 24 }}>
          {obligation.recurrence ? (
            <form action={renewObligationAction.bind(null, obligation.id)}>
              <button type="submit" className="btn">
                {t("detail.renew")}
              </button>
              <p className="renew-hint">
                {t("detail.renewHint", {
                  date: formatDate(nextCycle(obligation.validUntil, obligation.recurrence)),
                })}
              </p>
            </form>
          ) : (
            <form
              action={renewObligationAction.bind(null, obligation.id)}
              style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}
            >
              <input
                type="date"
                name="explicitValidUntil"
                required
                className="field-input mono"
                style={{ maxWidth: 180 }}
                aria-label={t("detail.fieldValidUntil")}
              />
              <button type="submit" className="btn">
                {t("detail.renew")}
              </button>
              <span className="renew-hint" style={{ marginTop: 0 }}>
                {t("detail.renewPickDate")}
              </span>
            </form>
          )}
        </div>
        )}
      </div>

      <div className="detail-card">
        <div className="section-h" id="evidence">{t("detail.evidenceTitle")}</div>
        {obligation.evidence.length === 0 ? (
          <p className="empty-filter" style={{ padding: 0 }}>
            {t("detail.evidenceEmpty")}
          </p>
        ) : (
          obligation.evidence.map((e) => (
            <div key={e.id}>
              <div className="evidence-row">
                <div>
                  <span>{e.fileName}</span>
                  <br />
                  <span className="ef">
                    {formatDate(e.uploadedAt)}
                    {e.sha256 ? ` · ${e.sha256.slice(0, 12)}` : ""}
                  </span>
                </div>
                <EvidenceViewer evidenceId={e.id} fileName={e.fileName} locale={ctx.locale} />
              </div>
              {/* Demo tenants see the button too (greyed, with a tooltip) — unlike Edit/Upload,
                  which are hidden outright for a real VIEWER. A demo visitor should see the
                  feature exists, just not be able to burn API credits using it. */}
              {(canEdit || ctx.isDemo) && <CertificateRead evidenceId={e.id} isDemo={ctx.isDemo} locale={ctx.locale} />}
            </div>
          ))
        )}
        {canEdit && <EvidenceUpload tenantId={ctx.tenantId} obligationId={obligation.id} locale={ctx.locale} />}
      </div>

      <div className="detail-card">
        <div className="section-h">{t("documents.sectionTitle")}</div>
        {generatedDocuments.length === 0 ? (
          <p className="empty-filter" style={{ padding: 0 }}>
            {t("documents.empty")}
          </p>
        ) : (
          generatedDocuments.map((doc) => (
            <div className="evidence-row" key={doc.id}>
              <div>
                <span>{doc.title}</span>
                <br />
                <span className="ef">
                  {formatDate(doc.createdAt)} · {t("documents.legalBasisLabel")}: {doc.legalBasis}
                </span>
              </div>
              <a href={`/dashboard/obligations/${obligation.id}/documents/${doc.id}`} className="btn btn-ghost">
                {t("documents.download")}
              </a>
            </div>
          ))
        )}
        {/* Unlike CertificateRead/OCR above, this one actually works for demo tenants —
            see saveGeneratedDocument in lib/data/documents.ts for why. */}
        {(canGenerate || ctx.isDemo) && (
          <GenerateDocument obligationId={obligation.id} templates={documentTemplates} locale={ctx.locale} />
        )}
      </div>

      <div className="detail-card">
        <div className="section-h">{t("detail.auditTitle")}</div>
        {auditLog.length === 0 ? (
          <p className="empty-filter" style={{ padding: 0 }}>
            {t("detail.auditEmpty")}
          </p>
        ) : (
          auditLog.map((entry) => (
            <div className="audit-row" key={entry.id}>
              {formatDateTime(entry.createdAt)} ·{" "}
              <span className="actor">{entry.actor?.name ?? entry.actor?.email ?? "system"}</span> ·{" "}
              {summarizeAudit(entry)}
            </div>
          ))
        )}
      </div>

      <div className="detail-card">
        <div className="section-h">{t("detail.alertHistoryTitle")}</div>
        {alertLog.length === 0 ? (
          <p className="empty-filter" style={{ padding: 0 }}>
            {t("detail.alertHistoryEmpty")}
          </p>
        ) : (
          alertLog.map((entry) => (
            <div className="audit-row" key={entry.id}>
              {formatDateTime(entry.sentAt)} · <span className="mono">{entry.type}</span> · {entry.sentTo}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
