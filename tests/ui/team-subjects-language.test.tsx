/**
 * The same rule as language.test.tsx, for the screens and emails added with
 * the team, subjects and weekly-digest work: a Romanian or German tenant
 * never meets an English UI word — not on the team page, not in the subjects
 * list, not in the invitation or the Monday email it receives.
 */

import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator, type Locale } from "@/lib/i18n";
import { TeamList } from "@/components/app/TeamList";
import { SubjectList, subjectRegisterHref } from "@/components/app/SubjectList";
import { inviteEmail } from "@/lib/email/invite";
import { digestEmail } from "@/lib/email/digest";
import type { Digest } from "@/lib/alerts/digest";
import DigestUnsubscribePage from "@/app/digest/unsubscribe/page";
import { digestToken } from "@/lib/digest/token";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const NOW = new Date("2026-12-14T07:00:00Z"); // a Monday
const DAY = 86_400_000;

const ENGLISH_UI_WORDS = [
  "invite",
  "invited",
  "invitation",
  "member",
  "members",
  "role",
  "remove",
  "save",
  "resend",
  "team",
  "owner",
  "overdue",
  "coming",
  "subject",
  "subjects",
  "people",
  "equipment",
  "chemicals",
  "documents",
  "next",
  "week",
  "days",
  "unsubscribe",
  "sign",
  "your",
  "you",
  "hello",
  "obligation",
  "obligations",
];

function visibleText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z#0-9]+;/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\s+/g, " ");
}

function spokenText(html: string): string {
  return [...html.matchAll(/(?:aria-label|title|placeholder)="([^"]*)"/g)]
    .map((m) => m[1])
    .join(" | ");
}

/** Words German genuinely shares with English — "aus dem Team entfernen" is German. */
const SHARED: Partial<Record<Locale, readonly string[]>> = { de: ["team"] };

function englishWordsIn(text: string, locale?: Locale): string[] {
  const words = new Set(text.toLowerCase().match(/[a-zäöüßăâîșț]+/g) ?? []);
  const shared = (locale && SHARED[locale]) ?? [];
  return ENGLISH_UI_WORDS.filter((w) => words.has(w) && !shared.includes(w));
}

const noop = async () => {};

function renderTeam(locale: Locale): string {
  const t = createTranslator(locale);
  return renderToStaticMarkup(
    <TeamList
      t={t}
      readOnly={false}
      tenantName="Metalica Vest SRL"
      roles={["ADMIN", "MANAGER", "VIEWER"]}
      actions={{ changeRole: noop, remove: noop, resend: noop }}
      rows={[
        { userId: "u1", name: "Elena Munteanu", email: "elena@metalicavest.ro", role: "ADMIN", isSelf: true, pending: false, ownedLabel: null },
        { userId: "u2", name: null, email: "victor@metalicavest.ro", role: "MANAGER", isSelf: false, pending: true, ownedLabel: "3" },
      ]}
    />
  );
}

function renderSubjects(locale: Locale): string {
  const t = createTranslator(locale);
  return renderToStaticMarkup(
    <SubjectList
      locale={locale}
      t={t}
      groups={[
        {
          subjectType: "ASSET",
          title: t("subjects.group.ASSET"),
          rows: [
            { label: "Stivuitor 2.5t", href: "#", countLabel: "3", nextLabel: t("subjects.next", { date: "18.12.2026" }), status: "soon", days: 4 },
            { label: "Pod rulant 5t", href: "#", countLabel: "2", nextLabel: t("subjects.next", { date: "01.12.2026" }), status: "overdue", days: -13 },
          ],
        },
        {
          subjectType: "PERSON",
          title: t("subjects.group.PERSON"),
          rows: [{ label: "Gabriel Toma", href: "#", countLabel: "1", nextLabel: t("subjects.next", { date: "27.06.2027" }), status: "valid", days: 195 }],
        },
      ]}
    />
  );
}

function digestFor(locale: Locale): Digest {
  const item = (id: string, days: number, ownerId: string | null) => ({
    id,
    title: "Verificare PRAM",
    type: "ELECTRICAL" as const,
    subjectLabel: "Hala 1",
    siteName: "Timișoara",
    validUntil: new Date(NOW.getTime() + days * DAY),
    ownerId,
  });
  return {
    tenantId: "t1",
    tenantName: "Metalica Vest SRL",
    locale,
    expiringSoonDays: 60,
    userId: "u1",
    email: "elena@metalicavest.ro",
    name: "Elena",
    overdue: [item("o1", -5, "u1")],
    soon: [item("o2", 8, "u1"), item("o3", 25, "u1")],
    unassigned: [item("o4", 40, null)],
  };
}

function renderEmails(locale: Locale): string {
  const invite = inviteEmail({
    locale,
    email: "victor@metalicavest.ro",
    tenantName: "Metalica Vest SRL",
    inviterName: "Elena Munteanu",
    role: "MANAGER",
  });
  const digest = digestEmail(digestFor(locale), NOW, "https://example.test/unsub");
  return [invite.subject, invite.html, digest.subject, digest.html].join("\n");
}

describe("team, subjects and digest speak the tenant's language", () => {
  for (const locale of ["ro", "de"] as const) {
    it(`the team list has no English in ${locale}`, () => {
      const html = renderTeam(locale);
      expect(englishWordsIn(visibleText(html), locale)).toEqual([]);
      expect(englishWordsIn(spokenText(html), locale)).toEqual([]);
    });

    it(`the subjects list has no English in ${locale}`, () => {
      const html = renderSubjects(locale);
      expect(englishWordsIn(visibleText(html))).toEqual([]);
      expect(englishWordsIn(spokenText(html))).toEqual([]);
    });

    it(`the invitation and digest emails have no English in ${locale}`, () => {
      expect(englishWordsIn(visibleText(renderEmails(locale)), locale)).toEqual([]);
    });

    it(`the unsubscribe page has no English in ${locale}`, () => {
      process.env.CRON_SECRET = "test-secret";
      const token = digestToken("u1", "test-secret");
      const html = renderToStaticMarkup(
        DigestUnsubscribePage({ searchParams: { token, lang: locale } })
      );
      expect(englishWordsIn(visibleText(html))).toEqual([]);
    });
  }

  it("renders the Romanian copy", () => {
    const text = visibleText(renderTeam("ro") + renderSubjects("ro") + renderEmails("ro"));
    expect(text).toContain("Invitat – nu s-a conectat încă");
    expect(text).toContain("(tu)");
    expect(text).toContain("Echipamente");
    expect(text).toContain("Restant de 13 zile");
    expect(text).toContain("Elena Munteanu te-a invitat în Metalica Vest SRL pe GED");
    expect(text).toContain("Restante");
    expect(text).toContain("în următoarele 60 de zile");
    expect(text).toContain("Fără responsabil");
  });

  it("renders the German copy", () => {
    const text = visibleText(renderTeam("de") + renderSubjects("de") + renderEmails("de"));
    expect(text).toContain("Eingeladen – noch nicht angemeldet");
    expect(text).toContain("Anlagen und Geräte");
    expect(text).toContain("Elena Munteanu hat Sie zu Metalica Vest SRL in GED eingeladen");
    expect(text).toContain("Überfällig");
    expect(text).toContain("in den nächsten 60 Tagen");
  });

  it("only shows member controls for other people, never for yourself", () => {
    const html = renderTeam("en");
    // u1 is the signed-in admin: no role select, no remove button for them.
    expect(html).not.toContain('value="u1"');
    expect(html).toContain('value="u2"');
    // u2 is still pending, so they get the resend button.
    expect(html).toContain("Resend the invitation to victor@metalicavest.ro");
  });

  it("links each subject to the register filtered to exactly that subject", () => {
    expect(subjectRegisterHref("/dashboard/register", "ASSET", "Stivuitor 2.5t & co")).toBe(
      "/dashboard/register?subjectType=ASSET&subject=Stivuitor+2.5t+%26+co"
    );
  });
});
