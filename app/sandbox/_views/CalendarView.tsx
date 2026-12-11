"use client";

// Mirror of app/dashboard/calendar: the same month grid (an agenda on a
// phone), "Toți / Ale mele", month navigation. The subscription links need a
// real account, so in their place the sandbox says what you'd get.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { dayKey, gridDays, monthKey, monthRange, parseMonth, shiftMonth, type MonthRef } from "@/lib/domain/month";
import { deriveStatus } from "@/lib/domain/status";
import { snapshotDay } from "@/lib/domain/trend";
import { LOCALE_TAG } from "@/lib/i18n/plural";
import { useSandbox } from "@/lib/sandbox/store";
import { PageHeader } from "@/components/app/PageHeader";
import { MonthCalendar, type CalendarDayVM } from "@/components/app/MonthCalendar";

const DAY = 86_400_000;

export function CalendarView() {
  const sp = useSearchParams();
  const sb = useSandbox();
  const { t, s, locale, state, href } = sb;
  const now = new Date();

  const todayKey = snapshotDay(now);
  const thisMonth = parseMonth(todayKey.slice(0, 7)) as MonthRef;
  const month = parseMonth(sp.get("month") ?? undefined) ?? thisMonth;
  const mine = sp.get("mine") === "1";
  const { from, to } = monthRange(month);
  const grid = gridDays(month);

  const tag = LOCALE_TAG[locale];
  const cap = (x: string) => x.charAt(0).toLocaleUpperCase(tag) + x.slice(1);
  const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(tag, { timeZone: "UTC", ...opts });
  const weekdayFmt = fmt({ weekday: "short" });
  const longFmt = fmt({ weekday: "long", day: "numeric", month: "long" });
  const monday = Date.UTC(2026, 0, 5);
  const weekdays = Array.from({ length: 7 }, (_, i) => cap(weekdayFmt.format(new Date(monday + i * DAY))));

  const byDay = new Map<string, typeof state.obligations>();
  for (const o of state.obligations) {
    if (mine && o.ownerId !== sb.me?.id) continue;
    byDay.set(o.validUntil, [...(byDay.get(o.validUntil) ?? []), o]);
  }
  const days: CalendarDayVM[] = grid.map((d) => ({
    key: dayKey(d),
    dayNumber: d.getUTCDate(),
    longLabel: cap(longFmt.format(d)),
    inMonth: d >= from && d < to,
    isToday: dayKey(d) === todayKey,
    entries: (byDay.get(dayKey(d)) ?? [])
      .sort((a, b) => a.title.localeCompare(b.title, locale))
      .map((o) => ({
        id: o.id,
        href: href(`/obligations/${o.id}`),
        title: o.title,
        status: deriveStatus(new Date(`${o.validUntil}T00:00:00Z`), now, state.tenant.expiringSoonDays),
      })),
  }));

  const hrefFor = (m: MonthRef, isMine = mine) => {
    const p = new URLSearchParams({ month: monthKey(m) });
    if (isMine) p.set("mine", "1");
    return `${href("/calendar")}?${p.toString()}`;
  };

  return (
    <>
      <PageHeader title={t("calendar.title")} searchPlaceholder="" />

      <div className="tabrow" role="group" aria-label={t("register.scopeLabel")}>
        <Link href={hrefFor(month, false)} className={"tab" + (!mine ? " on" : "")} aria-current={!mine ? "true" : undefined}>
          {t("register.scope.all")}
        </Link>
        <Link href={hrefFor(month, true)} className={"tab" + (mine ? " on" : "")} aria-current={mine ? "true" : undefined}>
          {t("register.scope.mine")}
        </Link>
      </div>

      <MonthCalendar
        title={cap(fmt({ month: "long", year: "numeric" }).format(from))}
        weekdays={weekdays}
        days={days}
        prev={{ href: hrefFor(shiftMonth(month, -1)), label: t("calendar.month.prev") }}
        next={{ href: hrefFor(shiftMonth(month, 1)), label: t("calendar.month.next") }}
        today={monthKey(month) === monthKey(thisMonth) ? null : { href: hrefFor(thisMonth), label: t("nav.today") }}
        moreLabel={(count) => t("calendar.month.more", { count })}
        emptyLabel={t("calendar.month.empty")}
      />

      <h2 className="sec-title">{t("calendar.subscribeTitle")}</h2>
      <p className="pg-intro">{t("calendar.intro")}</p>
      <section className="card">
        <div className="card-body cal-body">
          <p className="cal-help subj-h">
            <CalendarPlus size={18} strokeWidth={1.8} aria-hidden="true" />
            {s.calendarSandboxNote}
          </p>
          <div className="cal-buttons">
            <span className="btn btn-sm" aria-disabled="true">{t("calendar.addOutlook")}</span>
            <span className="btn btn-sm btn-ghost" aria-disabled="true">{t("calendar.addGoogle")}</span>
            <span className="btn btn-sm btn-ghost" aria-disabled="true">{t("calendar.addApple")}</span>
          </div>
        </div>
      </section>
    </>
  );
}
