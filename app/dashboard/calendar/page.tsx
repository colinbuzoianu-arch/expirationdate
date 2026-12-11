// "Calendar" — subscribe to the expiry dates from Outlook, Google or an
// iPhone. Two feeds: what I own (with a reminder a week before) and the
// whole register. Open to every role: a Viewer can see the register, so they
// can see it in their calendar too.

import { CalendarPlus } from "lucide-react";
import { requireCtx } from "@/lib/auth/session";
import { getOrCreateCalendarNonce } from "@/lib/calendar/prefs";
import { calendarToken, type CalendarScope } from "@/lib/calendar/token";
import { feedPath, MINE_ALARM_DAYS } from "@/lib/calendar/feed";
import { createTranslator } from "@/lib/i18n";
import { PageHeader } from "@/components/app/PageHeader";
import { CopyField } from "@/components/app/CopyField";
import { resetCalendarLinksAction } from "./actions";
import Link from "next/link";
import { listObligationsInRange } from "@/lib/data/obligations";
import { dayKey, gridDays, monthKey, monthOf, monthRange, parseMonth, shiftMonth, type MonthRef } from "@/lib/domain/month";
import { deriveStatus } from "@/lib/domain/status";
import { snapshotDay } from "@/lib/domain/trend";
import { LOCALE_TAG } from "@/lib/i18n/plural";
import { MonthCalendar, type CalendarDayVM } from "@/components/app/MonthCalendar";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://getexpirationdate.com";

function links(httpsUrl: string, name: string) {
  const webcal = httpsUrl.replace(/^https?:\/\//, "webcal://");
  return {
    https: httpsUrl,
    webcal,
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
    outlook: `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(httpsUrl)}&name=${encodeURIComponent(name)}`,
  };
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: { notice?: string; error?: string; month?: string; mine?: string };
}) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  const secret = process.env.CRON_SECRET;
  const now = new Date();

  // --- The month view ---------------------------------------------------
  const todayKey = snapshotDay(now); // the Romanian calendar date
  const thisMonth: MonthRef = parseMonth(todayKey.slice(0, 7)) ?? monthOf(now);
  const month = parseMonth(searchParams.month) ?? thisMonth;
  const mine = searchParams.mine === "1";
  const { from, to } = monthRange(month);
  const grid = gridDays(month);
  const rows = await listObligationsInRange(
    ctx,
    grid[0],
    new Date(grid[grid.length - 1].getTime() + 86_400_000),
    mine ? ctx.userId : undefined
  );

  const tag = LOCALE_TAG[ctx.locale];
  const cap = (x: string) => x.charAt(0).toLocaleUpperCase(tag) + x.slice(1);
  const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(tag, { timeZone: "UTC", ...opts });
  const weekdayFmt = fmt({ weekday: "short" });
  const longFmt = fmt({ weekday: "long", day: "numeric", month: "long" });
  const monday = Date.UTC(2026, 0, 5); // any Monday
  const weekdays = Array.from({ length: 7 }, (_, i) => cap(weekdayFmt.format(new Date(monday + i * 86_400_000))));

  const byDay = new Map<string, typeof rows>();
  for (const r of rows) {
    const k = dayKey(r.validUntil);
    byDay.set(k, [...(byDay.get(k) ?? []), r]);
  }
  const days: CalendarDayVM[] = grid.map((d) => ({
    key: dayKey(d),
    dayNumber: d.getUTCDate(),
    longLabel: cap(longFmt.format(d)),
    inMonth: d >= from && d < to,
    isToday: dayKey(d) === todayKey,
    entries: (byDay.get(dayKey(d)) ?? []).map((r) => ({
      id: r.id,
      href: `/dashboard/obligations/${r.id}`,
      title: r.title,
      status: deriveStatus(r.validUntil, now, ctx.expiringSoonDays),
    })),
  }));

  const hrefFor = (m: MonthRef, isMine = mine) => {
    const p = new URLSearchParams({ month: monthKey(m) });
    if (isMine) p.set("mine", "1");
    return `/dashboard/calendar?${p.toString()}`;
  };

  let nonce: string | null = null;
  if (secret) {
    try {
      nonce = await getOrCreateCalendarNonce(ctx.userId);
    } catch (err) {
      console.error("Calendar page: reading the link nonce failed:", err);
    }
  }

  const feeds =
    nonce && secret
      ? (["mine", "all"] as const).map((scope: CalendarScope) => {
          const token = calendarToken(
            { userId: ctx.userId, tenantId: ctx.tenantId, scope, nonce: nonce as string },
            secret
          );
          const name = t(`calendar.name.${scope}`, { tenant: ctx.tenantName });
          return {
            scope,
            title: t(`calendar.scope.${scope}.title`),
            help: t(`calendar.scope.${scope}.help`, { tenant: ctx.tenantName, days: MINE_ALARM_DAYS }),
            ...links(`${SITE_URL}${feedPath(token)}`, name),
          };
        })
      : null;

  return (
    <>
      <PageHeader title={t("calendar.title")} searchPlaceholder="" />

      {searchParams.error && <p className="alert-error">{searchParams.error}</p>}
      {searchParams.notice && <p className="alert-info">{searchParams.notice}</p>}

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

      {!feeds ? (
        <section className="card">
          <p className="empty-filter">{t("calendar.unavailable")}</p>
        </section>
      ) : (
        <>
          {feeds.map((f) => (
            <section key={f.scope} className="card">
              <div className="card-h">
                <h2 className="subj-h">
                  <CalendarPlus size={18} strokeWidth={1.8} aria-hidden="true" />
                  {f.title}
                </h2>
              </div>
              <div className="card-body cal-body">
                <p className="cal-help">{f.help}</p>
                <div className="cal-buttons">
                  <a href={f.outlook} target="_blank" rel="noopener noreferrer" className="btn btn-sm">
                    {t("calendar.addOutlook")}
                  </a>
                  <a href={f.google} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost">
                    {t("calendar.addGoogle")}
                  </a>
                  <a href={f.webcal} className="btn btn-sm btn-ghost">
                    {t("calendar.addApple")}
                  </a>
                </div>
                <CopyField
                  value={f.https}
                  label={t("calendar.copyLabel")}
                  copyLabel={t("calendar.copy")}
                  copiedLabel={t("calendar.copied")}
                />
              </div>
            </section>
          ))}

          <p className="cal-private">{t("calendar.private")}</p>

          <section className="card">
            <div className="card-h">
              <h2>{t("calendar.reset.title")}</h2>
            </div>
            <div className="card-body cal-body">
              <p className="cal-help">{t("calendar.reset.help")}</p>
              <form action={resetCalendarLinksAction}>
                <button type="submit" className="btn btn-sm btn-ghost">
                  {t("calendar.reset.button")}
                </button>
              </form>
            </div>
          </section>
        </>
      )}
    </>
  );
}
