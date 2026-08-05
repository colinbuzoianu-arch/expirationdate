import Link from "next/link";
import { requireCtx } from "@/lib/auth/session";
import { countByStatus, listObligationsPage, listDistinctAreas } from "@/lib/data/obligations";
import type { ObligationFilter } from "@/lib/data/obligations";
import type { Category } from "@/lib/domain/categories";
import type { Status } from "@/lib/domain/status";
import { daysUntil } from "@/lib/domain/status";
import { formatDate } from "@/lib/domain/format";
import { hasPermission } from "@/lib/auth/rbac";
import { createTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const CATEGORY_TABS: Category[] = ["Training", "Equipment", "PPE", "Chemicals", "Permits"];

const pillClass: Record<Status, string> = {
  valid: "pill p-ok",
  soon: "pill p-soon",
  overdue: "pill p-over",
};

type SearchParams = Record<string, string | string[] | undefined>;

function param(sp: SearchParams, key: string): string | undefined {
  const v = sp[key];
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

function buildHref(sp: SearchParams, updates: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const key of ["category", "area", "status", "q", "page"]) {
    const v = param(sp, key);
    if (v) params.set(key, v);
  }
  for (const [key, v] of Object.entries(updates)) {
    if (v === undefined) params.delete(key);
    else params.set(key, v);
  }
  const qs = params.toString();
  return qs ? `/dashboard?${qs}` : "/dashboard";
}

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  const category = param(searchParams, "category") as Category | undefined;
  const area = param(searchParams, "area");
  const status = param(searchParams, "status") as Status | undefined;
  const q = param(searchParams, "q");
  const page = Number(param(searchParams, "page") ?? "1") || 1;

  const filter: ObligationFilter = { category, area, status, q };

  const [counts, areas, pageData] = await Promise.all([
    countByStatus(ctx),
    listDistinctAreas(ctx),
    listObligationsPage(ctx, { ...filter, page }),
  ]);

  const totalObligations = counts.valid + counts.soon + counts.overdue;
  const canCreate = hasPermission(ctx, "obligation.create");
  const canExportPdf = hasPermission(ctx, "audit.export");
  const added = param(searchParams, "added");

  return (
      <>
      {added && (
        <p className="alert-info">{t("setup.successBanner", { count: added })}</p>
      )}
      <div className="appwin">
        <div className="appbar">
          <span className="dots">
            <i></i>
            <i></i>
            <i></i>
          </span>
          <span className="url">app.getexpirationdate.com/dashboard</span>
          <span className="who">{ctx.role} · Site</span>
        </div>

        {totalObligations === 0 ? (
          <div className="appbody">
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
          </div>
        ) : (
          <div className="appbody">
            <div className="stats">
              <Link href={buildHref(searchParams, { status: status === "valid" ? undefined : "valid", page: undefined })} className="stat v">
                <div className="num">{counts.valid}</div>
                <div className="lab">{t("stats.valid")}</div>
              </Link>
              <Link href={buildHref(searchParams, { status: status === "soon" ? undefined : "soon", page: undefined })} className="stat s">
                <div className="num">{counts.soon}</div>
                <div className="lab">{t("stats.soon", { days: ctx.expiringSoonDays })}</div>
              </Link>
              <Link href={buildHref(searchParams, { status: status === "overdue" ? undefined : "overdue", page: undefined })} className="stat o">
                <div className="num">{counts.overdue}</div>
                <div className="lab">{t("stats.overdue")}</div>
              </Link>
            </div>

            <div className="tabrow">
              <Link
                href={buildHref(searchParams, { category: undefined, page: undefined })}
                className={"tab" + (!category ? " on" : "")}
              >
                {t("tabs.all")}
              </Link>
              {CATEGORY_TABS.map((c) => (
                <Link
                  key={c}
                  href={buildHref(searchParams, { category: c === category ? undefined : c, page: undefined })}
                  className={"tab" + (category === c ? " on" : "")}
                >
                  {t(`category.${c}`)}
                </Link>
              ))}
            </div>

            {areas.length > 0 && (
              <div className="tabrow">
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

            <div className="dash-toolbar">
              <form action="/dashboard" method="get" className="search-input" style={{ display: "flex", gap: 8, flex: 1 }}>
                {category && <input type="hidden" name="category" value={category} />}
                {area && <input type="hidden" name="area" value={area} />}
                {status && <input type="hidden" name="status" value={status} />}
                <input
                  type="search"
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder={t("search.placeholder")}
                  aria-label={t("search.placeholder")}
                  className="field-input"
                />
              </form>
              <div style={{ display: "flex", gap: 10 }}>
                <a href="/dashboard/export/csv" className="btn btn-ghost">
                  {t("export.csv")}
                </a>
                {canExportPdf && (
                  <a href="/dashboard/export/pdf" className="btn btn-ghost">
                    {t("export.pdf")}
                  </a>
                )}
              </div>
            </div>

            <div className="trow head">
              <span>{t("table.obligation")}</span>
              <span className="cell">{t("table.area")}</span>
              <span className="cell">{t("table.validUntil")}</span>
              <span>{t("table.status")}</span>
            </div>

            {pageData.rows.map((o) => {
              const note =
                o.status === "overdue"
                  ? t("status.overdue")
                  : o.status === "soon"
                  ? t("status.soon", { days: daysUntil(o.validUntil, new Date()) })
                  : t("status.valid");
              return (
                <Link href={`/dashboard/obligations/${o.id}`} className="trow" key={o.id}>
                  <span>
                    <span className="on-nm">{o.title}</span>
                    <br />
                    <span className="on-sub">{o.subjectLabel}</span>
                  </span>
                  <span className="cell">{o.area ?? "—"}</span>
                  <span className="cell dt">{formatDate(o.validUntil)}</span>
                  <span className={pillClass[o.status]}>{note}</span>
                </Link>
              );
            })}

            {pageData.rows.length === 0 && (
              <p className="empty-filter">{t("emptyFilter.message")}</p>
            )}

            {pageData.totalPages > 1 && (
              <div className="pagination">
                <Link
                  href={buildHref(searchParams, { page: page > 1 ? String(page - 1) : undefined })}
                  className={page <= 1 ? "off" : ""}
                >
                  {t("pagination.prev")}
                </Link>
                <span className="mono">{t("pagination.summary", { page, totalPages: pageData.totalPages })}</span>
                <Link
                  href={buildHref(searchParams, { page: String(page + 1) })}
                  className={page >= pageData.totalPages ? "off" : ""}
                >
                  {t("pagination.next")}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
      </>
  );
}
