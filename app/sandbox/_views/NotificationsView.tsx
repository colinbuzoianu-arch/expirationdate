"use client";

// Mirror of app/dashboard/notifications: the same derived list, the same
// "new" marking, read once the page has painted.

import { useEffect, useMemo } from "react";
import { daysUntil, deriveStatus } from "@/lib/domain/status";
import { formatDataDate, relativeStamp } from "@/lib/i18n/dates";
import { useSandbox } from "@/lib/sandbox/store";
import { PageHeader } from "@/components/app/PageHeader";
import { NotificationList, type NotificationVM } from "@/components/app/NotificationList";

export function NotificationsView() {
  const sb = useSandbox();
  const { t, locale, state, href } = sb;

  // Frozen at first paint, so marking as read doesn't wipe the "new" badges
  // off the list the visitor is looking at.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => sb.notifications(), [state.role]);
  const now = new Date();

  useEffect(() => {
    sb.markNotificationsSeen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.role]);

  const items: NotificationVM[] = list.map((n) => ({
    id: n.id,
    kind: n.kind,
    href: href(`/obligations/${n.obligationId}`),
    text:
      n.kind === "overdue"
        ? t("notif.overdue", { title: n.title })
        : n.kind === "dueSoon"
        ? t("notif.dueSoon", { title: n.title })
        : n.kind === "unassigned"
        ? t("notif.unassigned", { title: n.title })
        : n.actorName
        ? t("notif.assigned", { actor: n.actorName, title: n.title })
        : t("notif.assignedNoActor", { title: n.title }),
    when: n.kind === "assigned" ? relativeStamp(n.at, now, locale, t) : formatDataDate(n.validUntil, locale),
    type: n.type,
    status: deriveStatus(n.validUntil, now, state.tenant.expiringSoonDays),
    days: daysUntil(n.validUntil, now),
    isNew: n.isNew,
  }));

  return (
    <>
      <PageHeader title={t("nav.notifications")} searchPlaceholder="" />
      <p className="pg-intro">{t("notif.intro")}</p>
      <section className="card">
        <NotificationList items={items} locale={locale} t={t} />
      </section>
    </>
  );
}
