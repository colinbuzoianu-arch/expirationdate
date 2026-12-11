// The bell's page: what needs this person — their overdue and soon-due
// obligations, what someone assigned to them, and (for admins) urgent
// obligations nobody owns. Opening it marks everything as read.

import { cookies } from "next/headers";
import { requireCtx } from "@/lib/auth/session";
import { listNotifications } from "@/lib/data/notifications";
import { lastSeenOrDefault, type Notification } from "@/lib/domain/notifications";
import { daysUntil, deriveStatus } from "@/lib/domain/status";
import { NOTIF_SEEN_COOKIE } from "@/lib/notifications/cookie";
import { createTranslator } from "@/lib/i18n";
import { formatDataDate, relativeStamp } from "@/lib/i18n/dates";
import { PageHeader } from "@/components/app/PageHeader";
import { NotificationList, type NotificationVM } from "@/components/app/NotificationList";
import { MarkSeen } from "@/components/app/MarkSeen";
import { markNotificationsSeenAction } from "./actions";

export const dynamic = "force-dynamic";

function textFor(n: Notification, t: ReturnType<typeof createTranslator>): string {
  switch (n.kind) {
    case "overdue":
      return t("notif.overdue", { title: n.title });
    case "dueSoon":
      return t("notif.dueSoon", { title: n.title });
    case "unassigned":
      return t("notif.unassigned", { title: n.title });
    case "assigned":
      return n.actorName
        ? t("notif.assigned", { actor: n.actorName, title: n.title })
        : t("notif.assignedNoActor", { title: n.title });
  }
}

export default async function NotificationsPage() {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  const now = new Date();
  const lastSeen = lastSeenOrDefault(cookies().get(NOTIF_SEEN_COOKIE)?.value, now);

  const list = await listNotifications(ctx, lastSeen, now);
  const items: NotificationVM[] = list.map((n) => ({
    id: n.id,
    kind: n.kind,
    href: `/dashboard/obligations/${n.obligationId}`,
    text: textFor(n, t),
    // An assignment happened at a moment; an expiry is a date.
    when:
      n.kind === "assigned"
        ? relativeStamp(n.at, now, ctx.locale, t)
        : formatDataDate(n.validUntil, ctx.locale),
    type: n.type,
    status: deriveStatus(n.validUntil, now, ctx.expiringSoonDays),
    days: daysUntil(n.validUntil, now),
    isNew: n.isNew,
  }));

  return (
    <>
      <PageHeader title={t("nav.notifications")} searchPlaceholder="" />
      <p className="pg-intro">{t("notif.intro")}</p>
      <section className="card">
        <NotificationList items={items} locale={ctx.locale} t={t} />
      </section>
      <MarkSeen action={markNotificationsSeenAction} />
    </>
  );
}
