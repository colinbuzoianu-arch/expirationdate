import { describe, expect, it } from "vitest";
import { pickBaseline, snapshotDay, trendDirection } from "@/lib/domain/trend";
import { dayKey, gridDays, parseMonth, shiftMonth } from "@/lib/domain/month";

const NOW = new Date("2026-12-11T10:00:00Z");

describe("snapshot days", () => {
  it("uses the Romanian calendar date", () => {
    expect(snapshotDay(NOW)).toBe("2026-12-11");
    // 22:30 UTC on the 11th is already the 12th in Timișoara.
    expect(snapshotDay(new Date("2026-12-11T22:30:00Z"))).toBe("2026-12-12");
  });
});

describe("which past score the trend compares with", () => {
  const snap = (day: string, percent: number) => ({ day, percent });

  it("prefers the snapshot closest to 30 days ago", () => {
    const b = pickBaseline([snap("2026-11-01", 60), snap("2026-11-11", 68), snap("2026-11-20", 70)], NOW);
    expect(b).toEqual({ fromPercent: 68, daysAgo: 30 });
  });

  it("falls back to the oldest week-old snapshot when there is less history", () => {
    const b = pickBaseline([snap("2026-12-01", 71), snap("2026-12-03", 72), snap("2026-12-09", 74)], NOW);
    expect(b).toEqual({ fromPercent: 71, daysAgo: 10 });
  });

  it("says nothing with under a week of history", () => {
    expect(pickBaseline([snap("2026-12-08", 70), snap("2026-12-10", 72)], NOW)).toBeNull();
    expect(pickBaseline([], NOW)).toBeNull();
  });

  it("names the direction", () => {
    expect(trendDirection(75, 68)).toBe("up");
    expect(trendDirection(60, 68)).toBe("down");
    expect(trendDirection(68, 68)).toBe("same");
  });
});

describe("the month grid", () => {
  it("starts on the Monday before the 1st and ends on the Sunday after the last day", () => {
    const days = gridDays({ year: 2026, month: 12 }); // 1 Dec 2026 is a Tuesday
    expect(dayKey(days[0])).toBe("2026-11-30");
    expect(dayKey(days[days.length - 1])).toBe("2027-01-03");
    expect(days.length % 7).toBe(0);
  });

  it("parses and shifts months across years, and rejects nonsense", () => {
    expect(parseMonth("2027-01")).toEqual({ year: 2027, month: 1 });
    expect(parseMonth("2027-13")).toBeNull();
    expect(parseMonth("../etc")).toBeNull();
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2027, month: 1 }, -1)).toEqual({ year: 2026, month: 12 });
  });
});
