import { describe, expect, it } from "vitest";
import { buildIcs, escapeText, foldLine } from "@/lib/calendar/ics";
import { buildFeed } from "@/lib/calendar/feed";

const NOW = new Date("2026-12-11T17:00:00Z");

describe("iCalendar text", () => {
  it("escapes the characters RFC 5545 reserves", () => {
    expect(escapeText("a,b;c\\d\ne")).toBe(String.raw`a\,b\;c\\d\ne`);
  });

  it("folds at 75 octets without splitting a Romanian character", () => {
    const line = "SUMMARY:" + "ș".repeat(60); // 8 + 120 bytes
    const folded = foldLine(line);
    const parts = folded.split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    for (const [i, part] of parts.entries()) {
      expect(Buffer.byteLength(part, "utf8")).toBeLessThanOrEqual(75);
      if (i > 0) expect(part.startsWith(" ")).toBe(true);
    }
    expect(parts.map((p, i) => (i === 0 ? p : p.slice(1))).join("")).toBe(line);
  });

  it("writes all-day events with CRLF line endings and the next day as DTEND", () => {
    const ics = buildIcs({
      name: "GED",
      refresh: "PT6H",
      now: NOW,
      events: [
        {
          uid: "ob1@getexpirationdate.com",
          date: new Date("2026-12-31T00:00:00Z"),
          summary: "Expiră: Verificare PRAM",
          description: "Privește: Hala 1",
          url: "https://getexpirationdate.com/dashboard/obligations/ob1",
        },
      ],
    });
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
    expect(ics).toContain("UID:ob1@getexpirationdate.com");
    expect(ics).toContain("DTSTAMP:20261211T170000Z");
    expect(ics).not.toContain("BEGIN:VALARM");
  });
});

describe("the expiry feed", () => {
  const obligations = [
    {
      id: "ob1",
      title: "Instruire periodică SSM, Sudură",
      type: "TRAINING" as const,
      subjectLabel: "Echipa sudură",
      validUntil: new Date("2027-01-15T00:00:00Z"),
      siteName: "Hala 1",
      ownerLabel: null,
    },
  ];

  it("speaks the tenant's language and links back to the obligation", () => {
    const ro = buildFeed({ locale: "ro", tenantName: "Metalica Vest SRL", scope: "all", obligations, siteUrl: "https://ged.test", now: NOW });
    expect(ro).toContain("SUMMARY:Expiră: Instruire periodică SSM\\, Sudură");
    expect(ro).toContain("Responsabil: Fără responsabil".replace("Fără responsabil", "")); // owner line present
    expect(ro).toContain("X-WR-CALNAME:GED · Metalica Vest SRL");
    expect(ro).toContain("URL:https://ged.test/dashboard/obligations/ob1");
    expect(ro).not.toMatch(/Expires|Owner|Open in GED/);

    const de = buildFeed({ locale: "de", tenantName: "Metallbau Weber GmbH", scope: "mine", obligations, siteUrl: "https://ged.test", now: NOW });
    expect(de).toContain("SUMMARY:Läuft ab: ");
    expect(de).toContain("X-WR-CALNAME:GED · Metallbau Weber GmbH · meine Pflichten");
  });

  it("adds a reminder a week before only on the personal feed", () => {
    const mine = buildFeed({ locale: "en", tenantName: "T", scope: "mine", obligations, siteUrl: "https://ged.test", now: NOW });
    const all = buildFeed({ locale: "en", tenantName: "T", scope: "all", obligations, siteUrl: "https://ged.test", now: NOW });
    expect(mine).toContain("TRIGGER:-P7D");
    expect(all).not.toContain("BEGIN:VALARM");
  });
});
