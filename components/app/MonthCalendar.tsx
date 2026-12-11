// The in-app month view: a Monday-first grid on a desk, an agenda of only
// the days that have something on a phone (a 7-column grid at 390px leaves
// ~50px a day — enough for a dot, not for a title). Presentational: every
// label arrives translated.

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Status } from "@/lib/domain/status";

export interface CalendarEntryVM {
  id: string;
  href: string;
  title: string;
  status: Status;
}

export interface CalendarDayVM {
  key: string;
  dayNumber: number;
  /** "Joi, 18 dec." — for the phone agenda and screen readers. */
  longLabel: string;
  inMonth: boolean;
  isToday: boolean;
  entries: CalendarEntryVM[];
}

/** How many titles a grid cell shows before "+N". */
const CELL_LIMIT = 3;

export function MonthCalendar({
  title,
  weekdays,
  days,
  prev,
  next,
  today,
  moreLabel,
  emptyLabel,
}: {
  title: string;
  weekdays: string[];
  days: CalendarDayVM[];
  prev: { href: string; label: string };
  next: { href: string; label: string };
  today: { href: string; label: string } | null;
  moreLabel: (count: number) => string;
  emptyLabel: string;
}) {
  const withEntries = days.filter((d) => d.inMonth && d.entries.length > 0);

  return (
    <section className="card month">
      <div className="card-h month-h">
        <h2>{title}</h2>
        <div className="month-nav">
          {today && (
            <Link href={today.href} className="btn btn-sm btn-ghost">
              {today.label}
            </Link>
          )}
          <Link href={prev.href} className="btn-icon" aria-label={prev.label} title={prev.label}>
            <ChevronLeft size={18} strokeWidth={1.8} aria-hidden="true" />
          </Link>
          <Link href={next.href} className="btn-icon" aria-label={next.label} title={next.label}>
            <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="month-grid" role="grid" aria-label={title}>
        {weekdays.map((w) => (
          <div key={w} className="month-wd" role="columnheader">
            {w}
          </div>
        ))}
        {days.map((d) => (
          <div
            key={d.key}
            role="gridcell"
            aria-label={d.longLabel}
            className={`month-day${d.inMonth ? "" : " out"}${d.isToday ? " today" : ""}`}
          >
            <span className="month-num">{d.dayNumber}</span>
            {d.entries.slice(0, CELL_LIMIT).map((e) => (
              <Link key={e.id} href={e.href} className={`month-ev ev-${e.status}`} title={e.title}>
                {e.title}
              </Link>
            ))}
            {d.entries.length > CELL_LIMIT && (
              <span className="month-more">{moreLabel(d.entries.length - CELL_LIMIT)}</span>
            )}
          </div>
        ))}
      </div>

      <div className="month-agenda">
        {withEntries.length === 0 ? (
          <p className="empty-filter">{emptyLabel}</p>
        ) : (
          withEntries.map((d) => (
            <div key={d.key} className={`agenda-day${d.isToday ? " today" : ""}`}>
              <p className="agenda-date">{d.longLabel}</p>
              {d.entries.map((e) => (
                <Link key={e.id} href={e.href} className={`month-ev ev-${e.status}`}>
                  {e.title}
                </Link>
              ))}
            </div>
          ))
        )}
      </div>
      {withEntries.length === 0 && <p className="empty-filter month-empty-desk">{emptyLabel}</p>}
    </section>
  );
}
