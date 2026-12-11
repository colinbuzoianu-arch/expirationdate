// The whole "Today" screen, assembled from data and nothing else: every
// sentence, label and plural is built here, so /dashboard and the three
// sandboxes cannot word the same number differently. The two apps supply
// rows and hrefs; this decides what it all says.

import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";
import {
  formatDataDate,
  formatMonthShort,
  formatZonedTime,
  zonedDayKey,
} from "@/lib/i18n/dates";
import { busiestWeek, nextAlertRun, type StatusCounts, type WeekBucket } from "@/lib/domain/today";
import { ActivityFeed, type ActivityItemVM } from "./ActivityFeed";
import { HorizonStrip } from "./HorizonStrip";
import { NeedsAction, type ActionRowVM } from "./NeedsAction";
import { StatusBand } from "./StatusBand";
import { trendDirection, type TrendBaseline } from "@/lib/domain/trend";
import type { Translate } from "./StatusChip";

export interface TodayHrefs {
  valid: string;
  soon: string;
  overdue: string;
  /** The register, filtered to what needs action. */
  needsAction: string;
}

export function TodayScreen({
  locale,
  t,
  now,
  counts,
  expiringSoonDays,
  alertsEnabled,
  hrefs,
  actionItems,
  actionTotal,
  renderActions,
  horizon,
  activity,
  trend,
}: {
  locale: Locale;
  t: Translate;
  now: Date;
  counts: StatusCounts;
  expiringSoonDays: number;
  alertsEnabled: boolean;
  hrefs: TodayHrefs;
  actionItems: ActionRowVM[];
  actionTotal: number;
  renderActions?: (row: ActionRowVM) => ReactNode;
  horizon: WeekBucket[];
  activity: ActivityItemVM[];
  /** The score this tenant had about a month ago, if there is history for it. */
  trend?: TrendBaseline | null;
}) {
  const daysPhrase = plural(t, locale, "count.days", expiringSoonDays);

  const overdueClause =
    counts.overdue > 0 ? plural(t, locale, "today.bandOverdue", counts.overdue) : null;
  const soonClause =
    counts.soon > 0
      ? plural(t, locale, "today.bandSoon", counts.soon, { days: daysPhrase })
      : null;

  const restClause =
    counts.total === 0
      ? t("today.bandEmpty")
      : !overdueClause && !soonClause
      ? t("today.bandAllGreen", { days: daysPhrase })
      : t("today.bandRest");

  const alertRun = nextAlertRun(now);
  const alertTime = formatZonedTime(alertRun, locale);
  const alertsLine = alertsEnabled
    ? t("today.nextAlerts", {
        when:
          zonedDayKey(alertRun, locale) === zonedDayKey(now, locale)
            ? t("today.alertsToday", { time: alertTime })
            : t("today.alertsTomorrow", { time: alertTime }),
      })
    : null;

  // A month tick only where the month actually changes, so thirteen columns
  // don't print "dec." four times in a row.
  let lastMonth = "";
  const monthLabels = horizon.map((bucket) => {
    const month = formatMonthShort(bucket.start, locale);
    if (month === lastMonth) return null;
    lastMonth = month;
    return month;
  });

  const busiest = busiestWeek(horizon);

  const trendLine =
    trend && counts.total > 0
      ? (() => {
          const direction = trendDirection(counts.percentValid, trend.fromPercent);
          return {
            direction,
            text: t(`today.trend.${direction}`, {
              from: trend.fromPercent,
              period: plural(t, locale, "count.days", trend.daysAgo),
            }),
          };
        })()
      : null;

  return (
    <>
      <StatusBand
        valid={counts.valid}
        soon={counts.soon}
        overdue={counts.overdue}
        percent={counts.percentValid}
        ringLabel={t("today.ringLabel")}
        ringAria={t("today.ringAria", { percent: counts.percentValid })}
        overdueClause={overdueClause}
        soonClause={soonClause}
        joiner={t("today.bandAnd")}
        restClause={restClause}
        alertsLine={alertsLine}
        trend={trendLine}
        counters={[
          { value: counts.valid, label: t("today.counterValid"), href: hrefs.valid, tone: "valid" },
          { value: counts.soon, label: t("today.counterSoon"), href: hrefs.soon, tone: "soon" },
          {
            value: counts.overdue,
            label: t("today.counterOverdue"),
            href: hrefs.overdue,
            tone: "overdue",
          },
        ]}
      />

      <div className="today-grid">
        <NeedsAction
          title={t("today.needsActionTitle")}
          countLabel={plural(t, locale, "count.obligations", actionTotal)}
          sortLabel={t("today.sortedByUrgency")}
          items={actionItems}
          seeAll={
            actionTotal > actionItems.length
              ? { href: hrefs.needsAction, label: t("today.seeAll", { count: actionTotal }) }
              : null
          }
          emptyTitle={t("today.emptyTitle")}
          emptyBody={t("today.emptyBody")}
          locale={locale}
          t={t}
          renderActions={renderActions}
        />

        <div className="today-col">
          <HorizonStrip
            title={t("today.horizonTitle")}
            buckets={horizon}
            monthLabels={monthLabels}
            note={
              busiest
                ? t("today.horizonBusiest", {
                    date: formatDataDate(busiest.start, locale),
                    renewals: plural(t, locale, "count.renewals", busiest.total),
                  })
                : null
            }
            emptyNote={t("today.horizonEmpty")}
          />
          <ActivityFeed
            title={t("today.activityTitle")}
            items={activity}
            emptyNote={t("today.activityEmpty")}
          />
        </div>
      </div>
    </>
  );
}
