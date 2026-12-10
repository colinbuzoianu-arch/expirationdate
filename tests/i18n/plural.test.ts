import { describe, expect, it } from "vitest";
import { plural, pluralForm } from "@/lib/i18n/plural";
import { createTranslator } from "@/lib/i18n";

describe("pluralForm", () => {
  // Romanian is the reason this module exists: it needs a third form, and
  // the boundary is not where an English speaker would guess.
  it("gives Romanian one / few / other", () => {
    expect(pluralForm("ro", 1)).toBe("one");
    expect(pluralForm("ro", 2)).toBe("few");
    expect(pluralForm("ro", 19)).toBe("few");
    expect(pluralForm("ro", 20)).toBe("other");
    expect(pluralForm("ro", 60)).toBe("other");
    // 0 takes the "few" form in Romanian — "0 zile", not "0 de zile".
    expect(pluralForm("ro", 0)).toBe("few");
  });

  it("gives German and English one / other only", () => {
    for (const locale of ["de", "en"] as const) {
      expect(pluralForm(locale, 1)).toBe("one");
      expect(pluralForm(locale, 2)).toBe("other");
      expect(pluralForm(locale, 20)).toBe("other");
    }
  });
});

describe("plural", () => {
  it("renders the Romanian day phrases the brief calls out", () => {
    const t = createTranslator("ro");
    expect(plural(t, "ro", "count.days", 1)).toBe("1 zi");
    expect(plural(t, "ro", "count.days", 5)).toBe("5 zile");
    expect(plural(t, "ro", "count.days", 20)).toBe("20 de zile");
    expect(plural(t, "ro", "count.days", 35)).toBe("35 de zile");
    expect(plural(t, "ro", "chip.overdueDays", 21)).toBe("Restant de 21 de zile");
  });

  it("agrees with each language's own grammar", () => {
    expect(plural(createTranslator("de"), "de", "chip.overdueDays", 1)).toBe("1 Tag überfällig");
    expect(plural(createTranslator("de"), "de", "chip.overdueDays", 3)).toBe("3 Tage überfällig");
    expect(plural(createTranslator("en"), "en", "chip.soonDays", 1)).toBe("In 1 day");
    expect(plural(createTranslator("en"), "en", "chip.soonDays", 8)).toBe("In 8 days");
  });

  it("interpolates extra vars alongside the count", () => {
    const t = createTranslator("ro");
    expect(plural(t, "ro", "today.bandSoon", 5, { days: "60 de zile" })).toBe(
      "5 expiră în următoarele 60 de zile"
    );
  });
});
