"use client";

// The sandbox register — a mirror of app/dashboard/page.tsx, with the Prisma
// queries swapped for the in-memory store and the filters still living in the
// URL, so a filtered view is as linkable here as it is in the real app.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { CATEGORY_TYPES, type Category } from "@/lib/domain/categories";
import { useSandbox, can, daysUntil, type Status } from "@/lib/sandbox/store";
import { buildRegisterCsv } from "@/lib/export/csv";
import { t } from "@/lib/sandbox/t";

const CATEGORY_TABS: Category[] = ["Training", "Equipment", "PPE", "Chemicals", "Permits"];
const PAGE_SIZE = 50;

const pillClass: Record<Status, string> = {
  valid: "pill p-ok",
  soon: "pill p-soon",
  overdue: "pill p-over",
};

export default function SandboxRegisterPage() {
  const sp = useSearchParams();
  const { state, statusOf, areas, memberLabel } = useSandbox();

  const category = (sp.get("category") || undefined) as Category | undefined;
  const area = sp.get("area") || undefined;
  const status = (sp.get("status") || undefined) as Status | undefined;
  const q = sp.get("q") || undefined;
  const page = Number(sp.get("page") ?? "1") || 1;
  const added = sp.get("added");

  const canCreate = can(state.role, "obligation.create");
  const canExportPdf = can(state.role, "audit.export");

  const counts = useMemo(() => {
    const c = { valid: 0, soon: 0, overdue: 0 };
    for (const o of state.obligations) c[statusOf(o)] += 1;
    return c;
  }, [state.obligations, statusOf]);

  const filtered = useMemo(() => {
    const needle = q?.trim().toLowerCase();
    return state.obligations
      .filter((o) => {
        if (category && !(CATEGORY_TYPES[category] as readonly string[]).includes(o.type)) return false;
        if (area && o.area !== area) return false;
        if (status && statusOf(o) !== status) return false;
        if (needle && !`${o.title} ${o.subjectLabel}`.toLowerCase().includes(needle)) return false;
        return true;
      })
      .sort((a, b) => a.validUntil.localeCompare(b.validUntil));
  }, [state.obligations, category, area, status, q, statusOf]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalObligations = state.obligations.length;

  function buildHref(updates: Record<string, string | undefined>): string {
    const params = new URLSearchParams();
    for (const key of ["category", "area", "status", "q", "page"]) {
      const v = sp.get(key);
      if (v) params.set(key, v);
    }
    for (const [key, v] of Object.entries(updates)) {
      if (v === undefined) params.delete(key);
      else params.set(key, v);
    }
    const qs = params.toString();
    return qs ? `/sandbox?${qs}` : "/sandbox";
  }

  function downloadCsv() {
    // The real export's own builder, byte for byte (BOM included) — the file
    // a sandbox visitor opens in Excel is the file they'd get with an account.
    const csv = buildRegisterCsv(
      filtered.map((o) => ({
        title: o.title,
        type: o.type,
        subjectLabel: o.subjectLabel,
        area: o.area,
        ownerLabel: memberLabel(o.ownerId),
        legalBasis: o.legalBasis,
        validFrom: o.validFrom ? new Date(`${o.validFrom}T00:00:00Z`) : null,
        validUntil: new Date(`${o.validUntil}T00:00:00Z`),
        status: statusOf(o),
        recurrence: o.recurrence,
        catalogueId: null,
      }))
    );

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "registru-obligatii.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {added && <p className="alert-info">{t("setup.successBanner", { count: added })}</p>}
      <div className="appwin">
      <div className="appbar">
        <span className="dots">
          <i></i>
          <i></i>
          <i></i>
        </span>
        <span className="url">app.getexpirationdate.com/dashboard</span>
        <span className="who">
          {state.role} · {state.tenant.name}
        </span>
      </div>

      {totalObligations === 0 ? (
        <div className="appbody">
          <div className="empty-register">
            <h3>{t("emptyRegister.title")}</h3>
            <p>{t("emptyRegister.body")}</p>
            <div className="actions">
              {canCreate && (
                <Link href="/sandbox/setup" className="btn">
                  {t("emptyRegister.buildRegister")}
                </Link>
              )}
              {canCreate && (
                <Link href="/sandbox/new" className="btn btn-ghost">
                  {t("emptyRegister.addFirst")}
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="appbody">
          <div className="stats">
            <Link
              href={buildHref({ status: status === "valid" ? undefined : "valid", page: undefined })}
              className="stat v"
            >
              <div className="num">{counts.valid}</div>
              <div className="lab">{t("stats.valid")}</div>
            </Link>
            <Link
              href={buildHref({ status: status === "soon" ? undefined : "soon", page: undefined })}
              className="stat s"
            >
              <div className="num">{counts.soon}</div>
              <div className="lab">{t("stats.soon", { days: state.tenant.expiringSoonDays })}</div>
            </Link>
            <Link
              href={buildHref({ status: status === "overdue" ? undefined : "overdue", page: undefined })}
              className="stat o"
            >
              <div className="num">{counts.overdue}</div>
              <div className="lab">{t("stats.overdue")}</div>
            </Link>
          </div>

          <div className="tabrow">
            <Link href={buildHref({ category: undefined, page: undefined })} className={"tab" + (!category ? " on" : "")}>
              {t("tabs.all")}
            </Link>
            {CATEGORY_TABS.map((c) => (
              <Link
                key={c}
                href={buildHref({ category: c === category ? undefined : c, page: undefined })}
                className={"tab" + (category === c ? " on" : "")}
              >
                {t(`category.${c}`)}
              </Link>
            ))}
          </div>

          {areas.length > 0 && (
            <div className="tabrow">
              <Link href={buildHref({ area: undefined, page: undefined })} className={"tab" + (!area ? " on" : "")}>
                {t("tabs.allAreas")}
              </Link>
              {areas.map((a) => (
                <Link
                  key={a}
                  href={buildHref({ area: a === area ? undefined : a, page: undefined })}
                  className={"tab" + (area === a ? " on" : "")}
                >
                  {a}
                </Link>
              ))}
            </div>
          )}

          <div className="dash-toolbar">
            <form action="/sandbox" method="get" className="search-input" style={{ display: "flex", gap: 8, flex: 1 }}>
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
              <button type="button" onClick={downloadCsv} className="btn btn-ghost">
                {t("export.csv")}
              </button>
              {canExportPdf && (
                <Link href="/sandbox/export" className="btn btn-ghost">
                  {t("export.pdf")}
                </Link>
              )}
            </div>
          </div>

          <div className="trow head">
            <span>{t("table.obligation")}</span>
            <span className="cell">{t("table.area")}</span>
            <span className="cell">{t("table.validUntil")}</span>
            <span>{t("table.status")}</span>
          </div>

          {rows.map((o) => {
            const s = statusOf(o);
            const note =
              s === "overdue"
                ? t("status.overdue")
                : s === "soon"
                ? t("status.soon", { days: daysUntil(o.validUntil) })
                : t("status.valid");
            return (
              <Link href={`/sandbox/obligations/${o.id}`} className="trow" key={o.id}>
                <span>
                  <span className="on-nm">{o.title}</span>
                  <br />
                  <span className="on-sub">{o.subjectLabel}</span>
                </span>
                <span className="cell">{o.area ?? "—"}</span>
                <span className="cell dt">{o.validUntil}</span>
                <span className={pillClass[s]}>{note}</span>
              </Link>
            );
          })}

          {rows.length === 0 && <p className="empty-filter">{t("emptyFilter.message")}</p>}

          {totalPages > 1 && (
            <div className="pagination">
              <Link href={buildHref({ page: page > 1 ? String(page - 1) : undefined })} className={page <= 1 ? "off" : ""}>
                {t("pagination.prev")}
              </Link>
              <span className="mono">{t("pagination.summary", { page, totalPages })}</span>
              <Link href={buildHref({ page: String(page + 1) })} className={page >= totalPages ? "off" : ""}>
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
