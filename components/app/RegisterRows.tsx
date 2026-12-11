// The register itself: a table on a desk, cards on a phone. Same rows, same
// order, no horizontal scrolling on a narrow screen — the table lives in its
// own scroll box and is simply replaced below 760px.

import Link from "next/link";
import type { ObligationType } from "@prisma/client";
import type { Status } from "@/lib/domain/status";
import type { Locale } from "@/lib/i18n";
import { ObligationTile } from "./ObligationIcon";
import { StatusChip, type Translate } from "./StatusChip";

export interface RegisterRowVM {
  id: string;
  href: string;
  title: string;
  /** "Instruiri · Legea 319/2006" — category and legal basis, already localised. */
  subtitle: string;
  site: string;
  owner: string;
  date: string;
  type: ObligationType;
  status: Status;
  days: number;
  evidenceCount: number;
}

/**
 * The selection checkbox for bulk actions. Plain markup — BulkBar, a client
 * component, finds these by their data-bulk group and does the rest.
 */
function SelectBox({ group, row, t }: { group: string; row: RegisterRowVM; t: Translate }) {
  return (
    <input
      type="checkbox"
      className="sel-box"
      data-bulk={group}
      value={row.id}
      aria-label={t("bulk.selectRow", { title: row.title })}
    />
  );
}

export function RegisterRows({
  rows,
  locale,
  t,
  selectGroup,
}: {
  rows: RegisterRowVM[];
  locale: Locale;
  t: Translate;
  /** When set, every row gets a checkbox for the bulk actions (editors only). */
  selectGroup?: string;
}) {
  return (
    <>
      <div className="reg-wrap">
        <table className="reg">
          <thead>
            <tr>
              {selectGroup && (
                <th className="sel-col">
                  <span className="sr-only">{t("bulk.label")}</span>
                </th>
              )}
              <th>{t("table.obligation")}</th>
              <th>{t("table.site")}</th>
              <th>{t("table.owner")}</th>
              <th>{t("table.validUntil")}</th>
              <th>{t("table.status")}</th>
              <th>{t("table.evidence")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {selectGroup && (
                  <td className="sel-col">
                    <SelectBox group={selectGroup} row={row} t={t} />
                  </td>
                )}
                <td>
                  <Link href={row.href} className="reg-ob">
                    <ObligationTile type={row.type} status={row.status} size="sm" />
                    <span>
                      <span className="reg-nm">{row.title}</span>
                      <br />
                      <span className="reg-sub">{row.subtitle}</span>
                    </span>
                  </Link>
                </td>
                <td className="reg-sub">{row.site}</td>
                <td className="reg-sub">{row.owner}</td>
                <td className="dt">{row.date}</td>
                <td>
                  <StatusChip status={row.status} days={row.days} locale={locale} t={t} />
                </td>
                <td>
                  {row.evidenceCount === 0 ? (
                    <span className="reg-missing">{t("table.evidenceMissing")}</span>
                  ) : (
                    <span className="dt">{row.evidenceCount}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="reg-cards">
        {rows.map((row) => {
          const card = (
          <Link
            href={row.href}
            key={row.id}
            className={`reg-card${row.status === "overdue" ? " over" : ""}`}
          >
            <ObligationTile type={row.type} status={row.status} />
            <span>
              <span className="reg-nm">{row.title}</span>
              <br />
              <span className="reg-sub">
                {row.site} · {row.owner}
              </span>
            </span>
            <span className="when">
              <span className="dt">{row.date}</span>
              <StatusChip status={row.status} days={row.days} locale={locale} t={t} />
            </span>
          </Link>
          );
          if (!selectGroup) return card;
          return (
            <div key={row.id} className="reg-card-sel">
              <label className="sel-cell">
                <SelectBox group={selectGroup} row={row} t={t} />
              </label>
              {card}
            </div>
          );
        })}
      </div>
    </>
  );
}
