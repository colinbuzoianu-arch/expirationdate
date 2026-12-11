// The notifications page body. Presentational and translated through t(),
// like the other cockpit pieces, so the language test can render it.

import Link from "next/link";
import type { ObligationType } from "@prisma/client";
import type { NotificationKind } from "@/lib/domain/notifications";
import type { Status } from "@/lib/domain/status";
import type { Locale } from "@/lib/i18n";
import { ObligationTile } from "./ObligationIcon";
import { StatusChip, type Translate } from "./StatusChip";

export interface NotificationVM {
  id: string;
  kind: NotificationKind;
  href: string;
  text: string;
  when: string;
  type: ObligationType;
  status: Status;
  days: number;
  isNew: boolean;
}

export function NotificationList({
  items,
  locale,
  t,
}: {
  items: NotificationVM[];
  locale: Locale;
  t: Translate;
}) {
  if (items.length === 0) {
    return <p className="empty-filter">{t("notif.empty")}</p>;
  }
  return (
    <ul className="notif-list">
      {items.map((n) => (
        <li key={n.id}>
          <Link href={n.href} className={`notif-row${n.isNew ? " new" : ""}`}>
            <ObligationTile type={n.type} status={n.kind === "assigned" ? "neutral" : n.status} size="sm" />
            <span className="notif-body">
              <span className="notif-tx">{n.text}</span>
              <span className="notif-at">
                {n.isNew && <span className="notif-new">{t("notif.new")}</span>}
                {n.when}
              </span>
            </span>
            <StatusChip status={n.status} days={n.days} locale={locale} t={t} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
