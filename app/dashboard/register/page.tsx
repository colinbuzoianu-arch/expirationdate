// "Registru" — the full list. This used to be /dashboard itself; the home
// screen is now "Azi" and this is where the filters, the search and the
// pagination live. Same queries as before, re-dressed: category chips with
// live counts, a table that becomes cards on a phone.

import Link from "next/link";
import type { SubjectType } from "@prisma/client";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { findCatalogueEntry } from "@/lib/catalogue";
import {
  countByCategory,
  countByStatus,
  listDistinctAreas,
  listObligationsPage,
  type ObligationFilter,
} from "@/lib/data/obligations";
import { CATEGORIES, type Category } from "@/lib/domain/categories";
import type { Status } from "@/lib/domain/status";
import type { ObligationRow } from "@/lib/domain/today";
import { createTranslator } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";
import { CategoryChips, type CategoryChip } from "@/components/app/CategoryChips";
import { PageHeader } from "@/components/app/PageHeader";
import { RegisterRows } from "@/components/app/RegisterRows";
import { registerRowVM } from "@/components/app/vm";
import { BulkBar } from "@/components/app/BulkBar";
import { listMembers } from "@/lib/data/tenants";
import { bulkEvidenceAction, bulkReassignAction, bulkRenewAction } from "./actions";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

/** "action" is the needs-action union, not a fourth status — see ObligationFilter. */
const STATUS_VALUES: readonly string[] = ["valid", "soon", "overdue", "action"];
const SUBJECT_TYPES: readonly string[] = ["PERSON", "ASSET", "SITE", "CHEMICAL", "DOCUMENT"];

function param(sp: SearchParams, key: string): string | undefined {
  const v = sp[key];
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

function buildHref(sp: SearchParams, updates: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const key of ["category", "area", "status", "q", "page", "mine", "subjectType", "subject"]) {
    const v = param(sp, key);
    if (v) params.set(key, v);
  }
  for (const [key, v] of Object.entries(updates)) {
    if (v === undefined) params.delete(key);
    else params.set(key, v);
  }
  const qs = params.toString();
  return qs ? `/dashboard/register?${qs}` : "/dashboard/register";
}

export default async function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  const now = new Date();

  const category = param(searchParams, "category") as Category | undefined;
  const area = param(searchParams, "area");
  const statusParam = param(searchParams, "status");
  const status = statusParam && STATUS_VALUES.includes(statusParam) ? statusParam : undefined;
  const q = param(searchParams, "q");
  const page = Number(param(searchParams, "page") ?? "1") || 1;
  const mine = param(searchParams, "mine") === "1";
  const subjectTypeParam = param(searchParams, "subjectType");
  const subjectType =
    subjectTypeParam && SUBJECT_TYPES.includes(subjectTypeParam)
      ? (subjectTypeParam as SubjectType)
      : undefined;
  const subject = subjectType ? param(searchParams, "subject") : undefined;

  const filter: ObligationFilter = {
    category,
    area,
    status: status === "action" ? undefined : (status as Status | undefined),
    needsAction: status === "action" || undefined,
    q,
    ownerId: mine ? ctx.userId : undefined,
    subjectType: subject ? subjectType : undefined,
    subject,
  };

  const [counts, categoryCounts, areas, pageData] = await Promise.all([
    countByStatus(ctx),
    countByCategory(ctx),
    listDistinctAreas(ctx),
    listObligationsPage(ctx, { ...filter, page }),
  ]);

  const total = counts.valid + counts.soon + counts.overdue;
  const canCreate = hasPermission(ctx, "obligation.create");
  // Bulk actions are edits: editors only, and never on the read-only demo.
  const canBulk = hasPermission(ctx, "obligation.update") && !ctx.isDemo;
  const members = canBulk ? await listMembers(ctx) : [];
  const canExportPdf = hasPermission(ctx, "audit.export");
  const added = param(searchParams, "added");

  const chips: CategoryChip[] = [
    {
      category: null,
      label: t("tabs.all"),
      count: total,
      href: buildHref(searchParams, { category: undefined, page: undefined }),
      active: !category,
    },
    ...CATEGORIES.map((c) => ({
      category: c,
      label: t(`category.${c}`),
      count: categoryCounts[c],
      href: buildHref(searchParams, {
        category: c === category ? undefined : c,
        page: undefined,
      }),
      active: category === c,
    })),
  ];

  const rows = pageData.rows.map((o) => {
    const row: ObligationRow = {
      id: o.id,
      title: o.title,
      type: o.type,
      subjectLabel: o.subjectLabel,
      area: o.area,
      siteName: o.site?.name ?? null,
      ownerLabel: o.owner?.name ?? o.owner?.email ?? null,
      legalBasis: o.catalogueId ? findCatalogueEntry(o.catalogueId)?.legalBasis ?? null : null,
      validFrom: o.validFrom,
      validUntil: o.validUntil,
      recurrence: o.recurrence,
      evidenceCount: o._count.evidence,
    };
    return registerRowVM(row, now, ctx.expiringSoonDays, {
      locale: ctx.locale,
      t,
      hrefFor: (id) => `/dashboard/obligations/${id}`,
      unassignedLabel: t("form.labelNoOwner"),
    });
  });

  if (total === 0) {
    return (
      <>
        <PageHeader title={t("nav.register")} searchPlaceholder={t("search.placeholder")} />
        <section className="card">
          <div className="empty-register">
            <h3>{t("emptyRegister.title")}</h3>
            <p>{t("emptyRegister.body")}</p>
            <div className="actions">
              {canCreate && (
                <Link href="/dashboard/setup" className="btn">
                  {t("emptyRegister.buildRegister")}
                </Link>
              )}
              {canCreate && (
                <Link href="/dashboard/new" className="btn btn-ghost">
                  {t("emptyRegister.addFirst")}
                </Link>
              )}
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      {added && <p className="alert-info">{t("setup.successBanner", { count: added })}</p>}

      <PageHeader
        title={t("nav.register")}
        searchAction="/dashboard/register"
        searchPlaceholder={t("search.placeholder")}
        searchValue={q}
        actions={
          <>
            <Link href="/dashboard/calendar" className="btn btn-sm btn-ghost">
              {t("nav.calendar")}
            </Link>
            <Link href="/dashboard/tags" className="btn btn-sm btn-ghost">
              {t("tags.registerButton")}
            </Link>
            <a href="/dashboard/export/csv" className="btn btn-sm btn-ghost">
              {t("export.csv")}
            </a>
            {canExportPdf && (
              <a href="/dashboard/export/pdf" className="btn btn-sm btn-ghost">
                {t("export.pdf")}
              </a>
            )}
            {canCreate && (
              <Link href="/dashboard/new" className="btn btn-sm">
                {t("nav.newObligation")}
              </Link>
            )}
          </>
        }
      />

      {subject && (
        <div className="subj-banner">
          <span>{t("register.subjectFilter", { subject })}</span>
          <Link href={buildHref(searchParams, { subjectType: undefined, subject: undefined, page: undefined })}>
            {t("register.clearSubject")}
          </Link>
        </div>
      )}

      <div className="tabrow" role="group" aria-label={t("register.scopeLabel")}>
        <Link
          href={buildHref(searchParams, { mine: undefined, page: undefined })}
          className={"tab" + (!mine ? " on" : "")}
          aria-current={!mine ? "true" : undefined}
        >
          {t("register.scope.all")}
        </Link>
        <Link
          href={buildHref(searchParams, { mine: "1", page: undefined })}
          className={"tab" + (mine ? " on" : "")}
          aria-current={mine ? "true" : undefined}
        >
          {t("register.scope.mine")}
        </Link>
      </div>

      <CategoryChips chips={chips} label={t("register.filterByCategory")} />

      {areas.length > 0 && (
        <div className="tabrow" role="group" aria-label={t("register.filterByArea")}>
          <Link
            href={buildHref(searchParams, { area: undefined, page: undefined })}
            className={"tab" + (!area ? " on" : "")}
          >
            {t("tabs.allAreas")}
          </Link>
          {areas.map((a) => (
            <Link
              key={a}
              href={buildHref(searchParams, { area: a === area ? undefined : a, page: undefined })}
              className={"tab" + (area === a ? " on" : "")}
            >
              {a}
            </Link>
          ))}
        </div>
      )}

      <section className="card">
        <div className="card-h">
          <h2>{plural(t, ctx.locale, "count.obligations", pageData.total)}</h2>
          {pageData.totalPages > 1 && (
            <span className="meta">
              {t("pagination.summary", { page, totalPages: pageData.totalPages })}
            </span>
          )}
        </div>

        {rows.length > 0 && canBulk && (
          <BulkBar
            group="register"
            locale={ctx.locale}
            tenantId={ctx.tenantId}
            members={members.map((m) => ({ id: m.id, label: m.name ?? m.email }))}
            actions={{ renew: bulkRenewAction, reassign: bulkReassignAction, attach: bulkEvidenceAction }}
          />
        )}

        {rows.length === 0 ? (
          <p className="empty-filter">{t("emptyFilter.message")}</p>
        ) : (
          <RegisterRows
            rows={rows}
            locale={ctx.locale}
            t={t}
            selectGroup={canBulk ? "register" : undefined}
          />
        )}
      </section>

      {pageData.totalPages > 1 && (
        <div className="pagination">
          <Link
            href={buildHref(searchParams, { page: page > 1 ? String(page - 1) : undefined })}
            className={page <= 1 ? "off" : ""}
          >
            {t("pagination.prev")}
          </Link>
          <span className="mono">
            {t("pagination.summary", { page, totalPages: pageData.totalPages })}
          </span>
          <Link
            href={buildHref(searchParams, { page: String(page + 1) })}
            className={page >= pageData.totalPages ? "off" : ""}
          >
            {t("pagination.next")}
          </Link>
        </div>
      )}
    </>
  );
}
