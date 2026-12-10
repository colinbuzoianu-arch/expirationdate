/**
 * Section 1 of the dashboard-redesign brief, enforced: a Romanian tenant
 * never sees "Renew" or "Overdue". Every shared screen is rendered in all
 * three languages and the RO and DE output is scanned for English UI words.
 *
 * It renders the real components, not a copy of their strings, so a label
 * hardcoded into JSX in a later change fails here rather than in front of a
 * customer.
 */

import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ObligationType } from "@prisma/client";
import { createTranslator, type Locale } from "@/lib/i18n";
import { formatHeaderDate, greetingKey } from "@/lib/i18n/dates";
import {
  countStatuses,
  horizonWeeks,
  needsAction,
  type ObligationRow,
} from "@/lib/domain/today";
import { PageHeader } from "@/components/app/PageHeader";
import { TodayScreen } from "@/components/app/TodayScreen";
import { CategoryChips } from "@/components/app/CategoryChips";
import { RegisterRows } from "@/components/app/RegisterRows";
import { actionRowVM, registerRowVM } from "@/components/app/vm";
import { CATEGORIES } from "@/lib/domain/categories";

// next/link needs an app router in context; here it only ever has to be an
// anchor, and `prefetch` is not an HTML attribute.
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...rest
  }: {
    href: string;
    children?: React.ReactNode;
    prefetch?: boolean;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const NOW = new Date("2026-12-10T09:00:00Z");
const DAY = 86_400_000;
const EXPIRING_SOON_DAYS = 60;

/**
 * English UI words that must never reach a Romanian or German screen.
 * Matched whole-word and case-insensitively, so German "Alle" and "Monate"
 * are not false positives — and shared words ("Import", "Status", "Audit",
 * "Manager") are deliberately not on the list.
 */
const ENGLISH_UI_WORDS = [
  "renew",
  "renewal",
  "renewals",
  "overdue",
  "valid",
  "register",
  "today",
  "yesterday",
  "search",
  "owner",
  "evidence",
  "missing",
  "expiring",
  "expires",
  "site",
  "sites",
  "day",
  "days",
  "week",
  "all",
  "none",
  "settings",
  "obligation",
  "obligations",
];

// Fixture data in the tenant's own language: the brief's rule is that the
// UI language and the data language match, so an English title in a German
// register would be a fixture bug, not a finding.
const DATA: Record<Locale, { title: string; subject: string; area: string; site: string; owner: string; basis: string }> = {
  ro: {
    title: "Instruire periodică SSM",
    subject: "Echipa B",
    area: "Hala 2",
    site: "Timișoara",
    owner: "A. Munteanu",
    basis: "Legea 319/2006",
  },
  de: {
    title: "Jährliche Sicherheitsunterweisung",
    subject: "Schicht B",
    area: "Halle 2",
    site: "Werk Augsburg",
    owner: "K. Brandt",
    basis: "ArbSchG §12",
  },
  en: {
    title: "Annual safety briefing",
    subject: "Shift B",
    area: "Hall 2",
    site: "Augsburg plant",
    owner: "K. Brandt",
    basis: "ArbSchG §12",
  },
};

function rows(locale: Locale): ObligationRow[] {
  const d = DATA[locale];
  const base = (id: string, days: number, type: ObligationType): ObligationRow => ({
    id,
    title: `${d.title} ${id}`,
    type,
    subjectLabel: d.subject,
    area: d.area,
    siteName: d.site,
    ownerLabel: d.owner,
    legalBasis: d.basis,
    validFrom: null,
    validUntil: new Date(Date.UTC(2026, 11, 10) + days * DAY),
    recurrence: "P1Y",
    evidenceCount: 0,
  });

  return [
    base("1", -20, "TRAINING"),
    base("2", 1, "PPE"),
    base("3", 8, "ISCIR"),
    base("4", 45, "SDS_REVIEW"),
    base("5", 200, "FIRE_SAFETY"),
    base("6", 240, "CUSTOM"),
  ];
}

function renderScreens(locale: Locale): string {
  const t = createTranslator(locale);
  const all = rows(locale);
  const counts = countStatuses(all, NOW, EXPIRING_SOON_DAYS);
  const queue = needsAction(all, NOW, EXPIRING_SOON_DAYS);
  const vmOptions = {
    locale,
    t,
    hrefFor: (id: string) => `/dashboard/obligations/${id}`,
    unassignedLabel: t("form.labelNoOwner"),
  };

  const today = renderToStaticMarkup(
    <>
      <PageHeader
        dateLine={formatHeaderDate(NOW, locale)}
        title={t(greetingKey(NOW))}
        searchAction="/dashboard/register"
        searchPlaceholder={t("search.placeholder")}
      />
      <TodayScreen
        locale={locale}
        t={t}
        now={NOW}
        counts={counts}
        expiringSoonDays={EXPIRING_SOON_DAYS}
        alertsEnabled
        hrefs={{
          valid: "/dashboard/register?status=valid",
          soon: "/dashboard/register?status=soon",
          overdue: "/dashboard/register?status=overdue",
          needsAction: "/dashboard/register?status=action",
        }}
        actionItems={queue.map((item) => actionRowVM(item, vmOptions))}
        actionTotal={queue.length}
        horizon={horizonWeeks(all, NOW, EXPIRING_SOON_DAYS)}
        activity={[
          { id: "a1", icon: "renewed", text: t("activity.renewed", { title: DATA[locale].title }), at: t("time.todayAt", { time: "15:42" }) },
          { id: "a2", icon: "alert", text: t("activity.alert", { title: DATA[locale].title }), at: t("time.yesterdayAt", { time: "09:10" }) },
          { id: "a3", icon: "settings", text: t("activity.settings"), at: "20.11.2026" },
        ]}
      />
    </>
  );

  const register = renderToStaticMarkup(
    <>
      <PageHeader
        title={t("nav.register")}
        searchAction="/dashboard/register"
        searchPlaceholder={t("search.placeholder")}
      />
      <CategoryChips
        label={t("register.filterByCategory")}
        chips={[
          { category: null, label: t("tabs.all"), count: all.length, href: "#", active: true },
          ...CATEGORIES.map((c) => ({
            category: c,
            label: t(`category.${c}`),
            count: 1,
            href: "#",
            active: false,
          })),
        ]}
      />
      <RegisterRows
        rows={all.map((row) => registerRowVM(row, NOW, EXPIRING_SOON_DAYS, vmOptions))}
        locale={locale}
        t={t}
      />
    </>
  );

  return `${today}\n${register}`;
}

/** Strip the markup so attribute names and class names aren't scanned. */
function visibleText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ");
}

/** Attribute values a screen reader does read: aria-label, title, placeholder. */
function spokenText(html: string): string {
  return [...html.matchAll(/(?:aria-label|title|placeholder)="([^"]*)"/g)]
    .map((m) => m[1])
    .join(" | ");
}

describe("the dashboard screens speak the tenant's language", () => {
  const markup: Record<Locale, string> = {
    ro: renderScreens("ro"),
    de: renderScreens("de"),
    en: renderScreens("en"),
  };

  it("renders the Romanian copy from the brief", () => {
    const text = visibleText(markup.ro);
    expect(text).toContain("Necesită acțiune");
    expect(text).toContain("Joi · 10 dec. 2026");
    expect(text).toContain("Bună dimineața");
    expect(text).toContain("pe verde");
    expect(text).toContain("Următoarele 90 de zile");
    expect(text).toContain("Activitate recentă");
    expect(text).toContain("Registru");
    expect(text).toContain("Lipsește");
  });

  it("renders the German copy", () => {
    const text = visibleText(markup.de);
    expect(text).toContain("Braucht Ihre Aufmerksamkeit");
    expect(text).toContain("Donnerstag · 10. Dez. 2026");
    expect(text).toContain("Guten Morgen");
    expect(text).toContain("im grünen Bereich");
    expect(text).toContain("Nächste 90 Tage");
    expect(text).toContain("Pflichtenregister");
    expect(text).toContain("Fehlt");
  });

  it("renders the English copy", () => {
    const text = visibleText(markup.en);
    expect(text).toContain("Needs action");
    expect(text).toContain("Thursday · 10 Dec 2026");
    expect(text).toContain("in the green");
    expect(text).toContain("Next 90 days");
    expect(text).toContain("Missing");
  });

  it("gets the Romanian plurals right", () => {
    const text = visibleText(markup.ro);
    // The amber threshold is 60 — "60 de zile", never "60 zile".
    expect(text).toContain("următoarele 60 de zile");
    expect(text).toContain("Restant de 20 de zile");
    expect(text).toContain("Peste 1 zi");
    expect(text).toContain("Peste 8 zile");
    expect(text).not.toMatch(/\b60 zile\b/);
  });

  it("gets the German and English plurals right", () => {
    expect(visibleText(markup.de)).toContain("1 Tag");
    expect(visibleText(markup.de)).toContain("20 Tage überfällig");
    expect(visibleText(markup.en)).toContain("In 1 day");
    expect(visibleText(markup.en)).toContain("20 days overdue");
  });

  it("would notice: the English output trips the same scan", () => {
    // Proves the detector below can fail. If this ever passes trivially,
    // the RO/DE assertions are worthless.
    const haystack = visibleText(markup.en);
    const found = ENGLISH_UI_WORDS.filter((word) =>
      new RegExp(`\\b${word}\\b`, "i").test(haystack)
    );
    expect(found.length).toBeGreaterThan(5);
  });

  for (const locale of ["ro", "de"] as const) {
    it(`has no English UI words anywhere in the ${locale} output`, () => {
      const haystack = `${visibleText(markup[locale])} ${spokenText(markup[locale])}`;
      const found = ENGLISH_UI_WORDS.filter((word) =>
        new RegExp(`\\b${word}\\b`, "i").test(haystack)
      );
      expect(found, `English UI words in the ${locale} screens`).toEqual([]);
    });
  }
});
