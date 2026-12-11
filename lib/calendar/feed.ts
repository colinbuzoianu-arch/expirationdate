// Turns a tenant's obligations into calendar events, in the tenant's
// language. Pure apart from the inputs it is handed, so the feed's content
// is testable without a request, a token or a database.

import type { ObligationType } from "@prisma/client";
import { createTranslator, type Locale } from "@/lib/i18n";
import { buildIcs, type IcsEvent } from "./ics";
import type { CalendarScope } from "./token";

export const FEED_REFRESH = "PT6H";
/** Reminder lead time for the "mine" feed; the "all" feed carries none, it would be noise. */
export const MINE_ALARM_DAYS = 7;

export interface FeedObligation {
  id: string;
  title: string;
  type: ObligationType;
  subjectLabel: string;
  validUntil: Date;
  siteName: string | null;
  ownerLabel: string | null;
}

export function feedPath(token: string): string {
  return `/api/calendar/${token}/ged.ics`;
}

export function buildFeed(input: {
  locale: Locale;
  tenantName: string;
  scope: CalendarScope;
  obligations: FeedObligation[];
  siteUrl: string;
  now: Date;
}): string {
  const t = createTranslator(input.locale);

  const events: IcsEvent[] = input.obligations.map((o) => {
    const url = `${input.siteUrl}/dashboard/obligations/${o.id}`;
    const details = [
      t("calendar.event.subject", { subject: o.subjectLabel }),
      o.siteName ? t("calendar.event.site", { site: o.siteName }) : null,
      t("calendar.event.owner", { owner: o.ownerLabel ?? t("form.labelNoOwner") }),
      t("calendar.event.open", { url }),
    ].filter((line): line is string => line !== null);

    return {
      uid: `${o.id}@getexpirationdate.com`,
      date: o.validUntil,
      summary: t("calendar.event.summary", { title: o.title }),
      description: details.join("\n"),
      url,
      alarmDaysBefore: input.scope === "mine" ? MINE_ALARM_DAYS : undefined,
    };
  });

  return buildIcs({
    name: t(`calendar.name.${input.scope}`, { tenant: input.tenantName }),
    refresh: FEED_REFRESH,
    events,
    now: input.now,
  });
}
