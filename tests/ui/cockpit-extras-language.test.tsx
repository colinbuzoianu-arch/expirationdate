/**
 * The trend line, the notifications list, the month calendar and the scan
 * screen in RO and DE: no English UI words, and the Romanian copy reads
 * the way the rest of the cockpit does.
 */
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator, type Locale } from "@/lib/i18n";
import { StatusBand } from "@/components/app/StatusBand";
import { NotificationList } from "@/components/app/NotificationList";
import { MonthCalendar } from "@/components/app/MonthCalendar";
import { ScanFlow } from "@/components/app/ScanFlow";
import { plural } from "@/lib/i18n/plural";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const ENGLISH = ["better", "worse", "same", "ago", "new", "overdue", "expires", "soon", "assigned", "owner", "previous", "next", "month", "more", "nothing", "take", "photo", "which", "obligation", "attach", "read", "date", "search"];

function render(locale: Locale): string {
  const t = createTranslator(locale);
  const noop = async () => ({ ok: true as const, evidenceId: "e", data: null as never });
  return renderToStaticMarkup(
    <>
      <StatusBand
        valid={15}
        soon={3}
        overdue={2}
        percent={75}
        ringLabel={t("today.ringLabel")}
        ringAria={t("today.ringAria", { percent: 75 })}
        overdueClause={null}
        soonClause={null}
        joiner=""
        restClause={t("today.bandRest")}
        alertsLine={null}
        trend={{ direction: "up", text: t("today.trend.up", { from: 68, period: plural(t, locale, "count.days", 30) }) }}
        counters={[]}
      />
      <NotificationList
        locale={locale}
        t={t}
        items={[
          { id: "1", kind: "overdue", href: "#", text: t("notif.overdue", { title: "Verificare PRAM" }), when: "05.12.2026", type: "ELECTRICAL", status: "overdue", days: -6, isNew: true },
          { id: "2", kind: "assigned", href: "#", text: t("notif.assigned", { actor: "Elena", title: "Stivuitor" }), when: "09:10", type: "AUTHORIZATION", status: "soon", days: 12, isNew: false },
        ]}
      />
      <NotificationList locale={locale} t={t} items={[]} />
      <MonthCalendar
        title="Decembrie 2026"
        weekdays={["L", "M", "M", "J", "V", "S", "D"]}
        days={[{ key: "2026-12-18", dayNumber: 18, longLabel: "18", inMonth: true, isToday: false, entries: [{ id: "a", href: "#", title: "Verificare stingătoare", status: "soon" }] }]}
        prev={{ href: "#", label: t("calendar.month.prev") }}
        next={{ href: "#", label: t("calendar.month.next") }}
        today={{ href: "#", label: t("nav.today") }}
        moreLabel={(count) => t("calendar.month.more", { count })}
        emptyLabel={t("calendar.month.empty")}
      />
      <ScanFlow
        locale={locale}
        tenantId="t"
        candidates={[{ id: "a", title: "Verificare PRAM", meta: "Hala 1", date: "05.12.2026", status: "overdue", mine: true }]}
        actions={{ attach: noop, read: noop, apply: noop, dismiss: noop }}
      />
    </>
  );
}

function words(html: string): Set<string> {
  const text = [
    html.replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/g, " "),
    ...[...html.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]*)"/g)].map((m) => m[1]),
  ].join(" ");
  return new Set(text.toLowerCase().match(/[a-zäöüßăâîșț]+/g) ?? []);
}

describe("trend, bell, month and scan speak the tenant's language", () => {
  for (const locale of ["ro", "de"] as const) {
    it(`has no English in ${locale}`, () => {
      // "date" is also Romanian ("doar date și dovezi" — only dates and proof).
      const shared = locale === "ro" ? ["date"] : [];
      expect(ENGLISH.filter((w) => !shared.includes(w) && words(render(locale)).has(w))).toEqual([]);
    });
  }

  it("renders the Romanian copy", () => {
    const html = render("ro");
    expect(html).toContain("Mai bine decât acum 30 de zile (68%)");
    expect(html).toContain("Verificare PRAM: termenul a expirat");
    expect(html).toContain("Elena ți-a atribuit Stivuitor");
    expect(html).toContain("Pentru ce obligație este?");
    expect(html).toContain("Fotografiază");
  });

  it("uses German dative after 'vor'", () => {
    expect(render("de")).toContain("Besser als vor 30 Tagen (68 %)");
  });
});
