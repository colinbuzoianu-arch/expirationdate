// The sandbox's own copy. TypeScript already refuses a missing key (the DE
// and EN tables are typed off the RO one), so what's left to check is what a
// type can't say: that nothing was left untranslated.
import { describe, it, expect } from "vitest";
import { SANDBOX_STRINGS, SANDBOX_BASE, SANDBOX_HOME, fill, sandboxStrings } from "@/lib/sandbox/t";
import type { Locale } from "@/lib/i18n";

/** ă â î ș ț and their capitals — letters only Romanian uses. */
const ROMANIAN_LETTERS = /[ăâîșțĂÂÎȘȚ]/;

function flatten(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(flatten);
  return [];
}

describe("SANDBOX_STRINGS", () => {
  it("has the same keys in all three languages", () => {
    const keys = (l: Locale) => JSON.stringify(Object.keys(SANDBOX_STRINGS[l]).sort());
    expect(keys("de")).toBe(keys("ro"));
    expect(keys("en")).toBe(keys("ro"));
  });

  it.each(["de", "en"] as Locale[])("leaves no Romanian text in %s", (locale) => {
    for (const value of flatten(SANDBOX_STRINGS[locale])) {
      expect(ROMANIAN_LETTERS.test(value), value).toBe(false);
    }
  });

  it("keeps the Romanian copy Romanian", () => {
    expect(SANDBOX_STRINGS.ro.bannerBody).toContain("Metalica Vest SRL");
    expect(SANDBOX_STRINGS.de.bannerBody).toContain("Metallbau Weber GmbH");
    expect(SANDBOX_STRINGS.en.bannerBody).toContain("Metallbau Weber GmbH");
  });

  it("addresses German visitors formally", () => {
    const german = flatten(SANDBOX_STRINGS.de).join(" ");
    expect(german).toMatch(/\bSie\b|\bIhre?\b/);
    // "du"/"dein" would be the wrong register for an EHS buyer.
    expect(german).not.toMatch(/\bdu\b|\bdein/i);
  });

  it("fills placeholders", () => {
    expect(fill(SANDBOX_STRINGS.de.audit.renewed, { date: "2027-01-31" })).toBe(
      "hat die Pflicht bis 2027-01-31 erneuert"
    );
    expect(fill(SANDBOX_STRINGS.en.documentReviewTitle, { title: "Betriebsanweisung" })).toBe(
      "Review — Betriebsanweisung"
    );
  });

  it("falls back to English for an unknown locale rather than throwing", () => {
    expect(sandboxStrings("fr" as Locale)).toBe(SANDBOX_STRINGS.en);
  });
});

describe("sandbox routes", () => {
  it("keeps Romanian at the bare /sandbox — live outreach links point there", () => {
    expect(SANDBOX_BASE.ro).toBe("/sandbox");
    expect(SANDBOX_BASE.de).toBe("/de/sandbox");
    expect(SANDBOX_BASE.en).toBe("/en/sandbox");
  });

  it("sends each sandbox back to its own landing page", () => {
    expect(SANDBOX_HOME).toEqual({ ro: "/ro", de: "/de", en: "/" });
  });
});
