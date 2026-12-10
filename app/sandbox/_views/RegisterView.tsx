"use client";

// The sandbox register — the same chips, table and cards /dashboard/register
// renders, with the Prisma queries swapped for the in-memory store and the
// filters still living in the URL, so a filtered view is as linkable here as
// it is in the real app.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import {
  CATEGORIES,
  CATEGORY_TYPES,
  categoryForType,
  type Category,
} from "@/lib/domain/categories";
import { deriveStatus as statusFor } from "@/lib/domain/status";
import type { ObligationRow } from "@/lib/domain/today";
import { plural } from "@/lib/i18n/plural";
import { useSandbox, can } from "@/lib/sandbox/store";
import { buildRegisterCsv } from "@/lib/export/csv";
import { CategoryChips, type CategoryChip } from "@/components/app/CategoryChips";
import { PageHeader } from "@/components/app/PageHeader";
import { RegisterRows } from "@/components/app/RegisterRows";
import { registerRowVM } from "@/components/app/vm";

const PAGE_SIZE = 50;
const STATUS_VALUES: readonly string[] = ["valid", "soon", "overdue", "action"];

export function RegisterView() {
  const sp = useSearchParams();
  const { state, rows, areas, t, s, locale, href } = useSandbox();
  const now = new Date();
  const expiringSoonDays = state.tenant.expiringSoonDays;

  const category = (sp.get("category") || undefined) as Category | undefined;
  const area = sp.get("area") || undefined;
  const statusParam = sp.get("status") || undefined;
  const status = statusParam && STATUS_VALUES.includes(statusParam) ? statusParam : undefined;
  const q = sp.get("q") || undefined;
  const page = Number(sp.get("page") ?? "1") || 1;
  const added = sp.get("added");

  const canCreate = can(state.role, "obligation.create");
  const canExportPdf = can(state.role, "audit.export");

  const registerBase = href("/register");

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
    for (const row of rows) counts[categoryForType(row.type)] += 1;
    return counts;
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = q?.trim().toLowerCase();
    return rows
      .filter((row) => {
        if (category && !(CATEGORY_TYPES[category] as readonly string[]).includes(row.type)) {
          return false;
        }
        if (area && row.area !== area) return false;
        if (status) {
          const rowStatus = statusFor(row.validUntil, now, expiringSoonDays);
          if (status === "action" ? rowStatus === "valid" : rowStatus !== status) return false;
        }
        if (needle && !`${row.title} ${row.subjectLabel}`.toLowerCase().includes(needle)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.validUntil.getTime() - b.validUntil.getTime());
    // `now` is a fresh Date each render; the dependency that matters is the
    // day it falls on, and the rows themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, category, area, status, q, expiringSoonDays]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
    return qs ? `${registerBase}?${qs}` : registerBase;
  }

  function downloadCsv() {
    // The real export's own builder, byte for byte (BOM included) — the file
    // a sandbox visitor opens in Excel is the file they'd get with an account.
    const csv = buildRegisterCsv(
      filtered.map((row: ObligationRow) => ({
        title: row.title,
        type: row.type,
        subjectLabel: row.subjectLabel,
        area: row.area,
        ownerLabel: row.ownerLabel,
        legalBasis: row.legalBasis,
        validFrom: row.validFrom,
        validUntil: row.validUntil,
        status: statusFor(row.validUntil, now, expiringSoonDays),
        recurrence: row.recurrence,
        catalogueId: null,
      }))
    );

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = s.csvFileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  const chips: CategoryChip[] = [
    {
      category: null,
      label: t("tabs.all"),
      count: rows.length,
      href: buildHref({ category: undefined, page: undefined }),
      active: !category,
    },
    ...CATEGORIES.map((c) => ({
      category: c,
      label: t(`category.${c}`),
      count: categoryCounts[c],
      href: buildHref({ category: c === category ? undefined : c, page: undefined }),
      active: category === c,
    })),
  ];

  const vmRows = pageRows.map((row) =>
    registerRowVM(row, now, expiringSoonDays, {
      locale,
      t,
      hrefFor: (id) => href(`/obligations/${id}`),
      unassignedLabel: t("form.labelNoOwner"),
    })
  );

  if (rows.length === 0) {
    return (
      <>
        <PageHeader title={t("nav.register")} searchPlaceholder={t("search.placeholder")} />
        <section className="card">
          <div className="empty-register">
            <h3>{t("emptyRegister.title")}</h3>
            <p>{t("emptyRegister.body")}</p>
            <div className="actions">
              {canCreate && (
                <Link href={href("/setup")} className="btn">
                  {t("emptyRegister.buildRegister")}
                </Link>
              )}
              {canCreate && (
                <Link href={href("/new")} className="btn btn-ghost">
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
        searchAction={registerBase}
        searchPlaceholder={t("search.placeholder")}
        searchValue={q}
        actions={
          <>
            <button type="button" onClick={downloadCsv} className="btn btn-sm btn-ghost">
              {t("export.csv")}
            </button>
            {canExportPdf && (
              <Link href={href("/export")} className="btn btn-sm btn-ghost">
                {t("export.pdf")}
              </Link>
            )}
            {canCreate && (
              <Link href={href("/new")} className="btn btn-sm">
                {t("nav.newObligation")}
              </Link>
            )}
          </>
        }
      />

      <CategoryChips chips={chips} label={t("register.filterByCategory")} />

      {areas.length > 0 && (
        <div className="tabrow" role="group" aria-label={t("register.filterByArea")}>
          <Link
            href={buildHref({ area: undefined, page: undefined })}
            className={"tab" + (!area ? " on" : "")}
          >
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

      <section className="card">
        <div className="card-h">
          <h2>{plural(t, locale, "count.obligations", filtered.length)}</h2>
          {totalPages > 1 && (
            <span className="meta">{t("pagination.summary", { page, totalPages })}</span>
          )}
        </div>

        {vmRows.length === 0 ? (
          <p className="empty-filter">{t("emptyFilter.message")}</p>
        ) : (
          <RegisterRows rows={vmRows} locale={locale} t={t} />
        )}
      </section>

      {totalPages > 1 && (
        <div className="pagination">
          <Link
            href={buildHref({ page: page > 1 ? String(page - 1) : undefined })}
            className={page <= 1 ? "off" : ""}
          >
            {t("pagination.prev")}
          </Link>
          <span className="mono">{t("pagination.summary", { page, totalPages })}</span>
          <Link
            href={buildHref({ page: String(page + 1) })}
            className={page >= totalPages ? "off" : ""}
          >
            {t("pagination.next")}
          </Link>
        </div>
      )}
    </>
  );
}
