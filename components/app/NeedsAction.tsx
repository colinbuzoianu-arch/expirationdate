// "Necesită acțiune": everything overdue or expiring soon, soonest first,
// five at a time. The queue an EHS manager works down in the morning.
//
// The action buttons are a render prop, not a fixed pair: /dashboard renews
// through a Server Action form and the sandbox renews through a click
// handler on in-memory state, and neither should have to pretend to be the
// other to reuse this list.

import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { ObligationType } from "@prisma/client";
import type { Status } from "@/lib/domain/status";
import type { Locale } from "@/lib/i18n";
import { ObligationTile } from "./ObligationIcon";
import { StatusChip, type Translate } from "./StatusChip";

export interface ActionRowVM {
  id: string;
  href: string;
  title: string;
  /** "Instruiri · Hala 2 · A. Munteanu" — built by the caller, already localised. */
  meta: string;
  date: string;
  type: ObligationType;
  status: Exclude<Status, "valid">;
  days: number;
  /** Without a recurrence the next date has to be picked by hand, on the
   *  detail page — so the row offers a link there instead of a renew button. */
  recurring: boolean;
}

export function NeedsAction({
  title,
  countLabel,
  sortLabel,
  items,
  seeAll,
  emptyTitle,
  emptyBody,
  locale,
  t,
  renderActions,
}: {
  title: string;
  countLabel: string;
  sortLabel: string;
  items: ActionRowVM[];
  seeAll: { href: string; label: string } | null;
  emptyTitle: string;
  emptyBody: string;
  locale: Locale;
  t: Translate;
  renderActions?: (row: ActionRowVM) => ReactNode;
}) {
  if (items.length === 0) {
    return (
      <section className="card">
        <div className="card-h">
          <h2>{title}</h2>
        </div>
        <div className="empty-calm">
          <span className="ic" aria-hidden="true">
            <ShieldCheck size={22} strokeWidth={1.8} />
          </span>
          <h3>{emptyTitle}</h3>
          <p>{emptyBody}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="card-h">
        <h2>{title}</h2>
        <span className="meta">
          {countLabel} · {sortLabel}
        </span>
      </div>

      {items.map((row) => (
        <div key={row.id} className={`act-row${row.status === "overdue" ? " over" : ""}`}>
          <ObligationTile type={row.type} status={row.status} />
          <Link href={row.href}>
            <span className="act-nm">{row.title}</span>
            <br />
            <span className="act-meta">{row.meta}</span>
          </Link>
          <span className="act-when">
            <span className="dt">{row.date}</span>
            <StatusChip status={row.status} days={row.days} locale={locale} t={t} />
          </span>
          <span className="act-actions">{renderActions?.(row)}</span>
        </div>
      ))}

      {seeAll && (
        <div className="card-foot">
          <Link href={seeAll.href}>{seeAll.label}</Link>
        </div>
      )}
    </section>
  );
}
