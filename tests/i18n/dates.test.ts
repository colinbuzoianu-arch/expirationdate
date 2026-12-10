import { describe, expect, it } from "vitest";
import {
  formatDataDate,
  formatHeaderDate,
  greetingKey,
  relativeStamp,
  zonedDayKey,
} from "@/lib/i18n/dates";
import { createTranslator } from "@/lib/i18n";

const DEC_10 = new Date("2026-12-10T00:00:00Z");

describe("formatDataDate", () => {
  it("is dd.mm.yyyy for RO and DE, dd MMM yyyy for EN", () => {
    expect(formatDataDate(DEC_10, "ro")).toBe("10.12.2026");
    expect(formatDataDate(DEC_10, "de")).toBe("10.12.2026");
    expect(formatDataDate(DEC_10, "en")).toBe("10 Dec 2026");
  });

  it("never shifts a day, whatever the machine's timezone is", () => {
    // A UTC-midnight date formatted in a negative-offset local zone would
    // print the 9th. Everything in lib/i18n/dates.ts pins timeZone: "UTC".
    const newYear = new Date("2027-01-01T00:00:00Z");
    expect(formatDataDate(newYear, "ro")).toBe("01.01.2027");
    expect(formatDataDate(newYear, "en")).toBe("01 Jan 2027");
  });
});

describe("formatHeaderDate", () => {
  it("leads with a capitalised long weekday in each language", () => {
    expect(formatHeaderDate(DEC_10, "ro")).toBe("Joi · 10 dec. 2026");
    expect(formatHeaderDate(DEC_10, "de")).toBe("Donnerstag · 10. Dez. 2026");
    expect(formatHeaderDate(DEC_10, "en")).toBe("Thursday · 10 Dec 2026");
  });
});

describe("greetingKey", () => {
  it("turns over at noon and at six", () => {
    expect(greetingKey(new Date("2026-12-10T07:30:00Z"))).toBe("today.greetingMorning");
    expect(greetingKey(new Date("2026-12-10T11:59:00Z"))).toBe("today.greetingMorning");
    expect(greetingKey(new Date("2026-12-10T12:00:00Z"))).toBe("today.greetingDay");
    expect(greetingKey(new Date("2026-12-10T18:00:00Z"))).toBe("today.greetingEvening");
  });
});

describe("relativeStamp", () => {
  const now = new Date("2026-12-10T16:00:00Z");
  const t = createTranslator("ro");

  it("says today, yesterday, then the weekday, then the date", () => {
    expect(relativeStamp(new Date("2026-12-10T15:42:00Z"), now, "ro", t)).toBe("azi 15:42");
    expect(relativeStamp(new Date("2026-12-09T09:10:00Z"), now, "ro", t)).toBe("ieri 09:10");
    expect(relativeStamp(new Date("2026-12-07T07:00:00Z"), now, "ro", t)).toMatch(/07:00$/);
    expect(relativeStamp(new Date("2026-11-20T07:00:00Z"), now, "ro", t)).toBe("20.11.2026");
  });
});

describe("zonedDayKey", () => {
  it("reads the alert run in the tenant's own zone, not in UTC", () => {
    // 07:00 UTC on the 10th is 09:00 in Bucharest and 08:00 in Berlin —
    // still the 10th in both, which is what the "today / tomorrow" wording
    // keys off. 23:30 UTC, however, is already the 11th in Bucharest.
    const run = new Date("2026-12-10T07:00:00Z");
    expect(zonedDayKey(run, "ro")).toBe("2026-12-10");
    expect(zonedDayKey(run, "de")).toBe("2026-12-10");
    expect(zonedDayKey(new Date("2026-12-10T23:30:00Z"), "ro")).toBe("2026-12-11");
  });
});
