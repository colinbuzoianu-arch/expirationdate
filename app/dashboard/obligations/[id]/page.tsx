import { notFound } from "next/navigation";
import Link from "next/link";
import { requireCtx } from "@/lib/auth/session";
import { getObligation } from "@/lib/data/obligations";
import { listAuditLog } from "@/lib/data/audit";
import { NotFoundError } from "@/lib/errors";
import { formatDate, formatDateTime } from "@/lib/domain/format";
import { nextCycle, recurrenceLabel } from "@/lib/domain/recurrence";
import { renewObligationAction } from "@/app/dashboard/actions";
import { hasPermission } from "@/lib/auth/rbac";
import { t } from "@/lib/i18n/app.en";
import type { Status } from "@/lib/domain/status";
import { EvidenceUpload } from "./EvidenceUpload";
import { EvidenceViewer } from "./EvidenceViewer";
import { CertificateRead } from "./CertificateRead";

export const dynamic = "force-dynamic";

const pillClass: Record<Status, string> = {
  valid: "pill p-ok",
  soon: "pill p-soon",
  overdue: "pill p-over",
};

function dateValue(v: unknown): string {
  if (typeof v === "string") return formatDate(new Date(v));
  if (v instanceof Date) return formatDate(v);
  return "—";
}

function summarizeAudit(entry: {
  action: string;
  before: unknown;
  after: unknown;
}): string {
  const before = (entry.before ?? {}) as Record<string, unknown>;
  const after = (entry.after ?? {}) as Record<string, unknown>;

  if (entry.action === "obligation.created") return "created";
  if (entry.action === "obligation.deleted") return "deleted";
  if (entry.action === "evidence.uploaded") {
    const fileName = after.fileName;
    return typeof fileName === "string" ? `evidence uploaded — ${fileName}` : "evidence uploaded";
  }
  if (entry.action === "evidence.ocr_dismissed") {
    return `certificate read dismissed (${String(after.confidence ?? "—")} confidence)`;
  }
  if (entry.action === "obligation.date_extracted") {
    const from = dateValue(before.validUntil);
    const to = dateValue(after.validUntil);
    const confidence = String(after.confidence ?? "—");
    return from !== to
      ? `valid until ${from} → ${to} · read from certificate (${confidence} confidence)`
      : `read from certificate (${confidence} confidence)`;
  }

  if ("validUntil" in before && "validUntil" in after) {
    const from = dateValue(before.validUntil);
    const to = dateValue(after.validUntil);
    if (from !== to) return `valid until ${from} → ${to}`;
  }

  if (entry.action === "obligation.updated") {
    const changed = Object.keys(after).filter(
      (k) => k !== "updatedAt" && JSON.stringify(before[k]) !== JSON.stringify(after[k])
    );
    return changed.length > 0 ? `updated ${changed.join(", ")}` : "updated";
  }

  return entry.action;
}

export default async function ObligationDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  const ctx = await requireCtx();

  let obligation;
  try {
    obligation = await getObligation(ctx, params.id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }

  const auditLog = await listAuditLog(ctx, { entity: "Obligation", entityId: params.id });
  const canEdit = hasPermission(ctx, "obligation.update");

  const note =
    obligation.status === "overdue"
      ? t("status.overdue")
      : obligation.status === "soon"
      ? t("status.soon", { days: Math.max(0, Math.ceil((obligation.validUntil.getTime() - Date.now()) / 86_400_000)) })
      : t("status.valid");

  return (
    <div>
      <Link href="/dashboard" className="dash-back">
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
            <dd>{obligation.type}</dd>
          </div>
          <div>
            <dt>{t("detail.fieldSubjectType")}</dt>
            <dd>{obligation.subjectType}</dd>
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
            <dd>{recurrenceLabel(obligation.recurrence)}</dd>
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
        <div className="section-h">{t("detail.evidenceTitle")}</div>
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
                <EvidenceViewer evidenceId={e.id} fileName={e.fileName} />
              </div>
              {/* Demo tenants see the button too (greyed, with a tooltip) — unlike Edit/Upload,
                  which are hidden outright for a real VIEWER. A demo visitor should see the
                  feature exists, just not be able to burn API credits using it. */}
              {(canEdit || ctx.isDemo) && <CertificateRead evidenceId={e.id} isDemo={ctx.isDemo} />}
            </div>
          ))
        )}
        {canEdit && <EvidenceUpload tenantId={ctx.tenantId} obligationId={obligation.id} />}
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
    </div>
  );
}
