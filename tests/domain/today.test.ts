import { describe, expect, it } from "vitest";
import type { ObligationType } from "@prisma/client";
import {
  busiestWeek,
  countStatuses,
  fromCounts,
  horizonWeeks,
  nextAlertRun,
  needsAction,
  type ObligationRow,
} from "@/lib/domain/today";

const NOW = new Date("2026-12-10T09:00:00Z");
const DAY = 86_400_000;

function row(id: string, daysFromNow: number, overrides: Partial<ObligationRow> = {}): ObligationRow {
  return {
    id,
    title: `Obligation ${id}`,
    type: "TRAINING" as ObligationType,
    subjectLabel: "Crew B",
    area: "Hala 2",
    siteName: "Timișoara",
    ownerLabel: "A. Munteanu",
    legalBasis: null,
    validFrom: null,
    validUntil: new Date(Date.UTC(2026, 11, 10) + daysFromNow * DAY),
    recurrence: "P1Y",
    evidenceCount: 1,
    ...overrides,
  };
}

describe("countStatuses", () => {
  it("counts the traffic light and the percentage on the ring", () => {
    const counts = countStatuses([row("a", -3), row("b", 10), row("c", 200), row("d", 300)], NOW, 60);
    expect(counts).toEqual({ valid: 2, soon: 1, overdue: 1, total: 4, percentValid: 50 });
  });

  it("reports 0% rather than NaN on an empty register", () => {
    expect(fromCounts({ valid: 0, soon: 0, overdue: 0 })).toEqual({
      valid: 0,
      soon: 0,
      overdue: 0,
      total: 0,
      percentValid: 0,
    });
  });
});

describe("needsAction", () => {
  it("is overdue and soon only, soonest first", () => {
    const queue = needsAction(
      [row("valid", 200), row("soon", 30), row("worst", -20), row("overdue", -2)],
      NOW,
      60
    );
    expect(queue.map((item) => item.row.id)).toEqual(["worst", "overdue", "soon"]);
    expect(queue[0]).toMatchObject({ status: "overdue", days: -20 });
    expect(queue[2]).toMatchObject({ status: "soon", days: 30 });
  });

  it("breaks ties by title, so the order never flickers between renders", () => {
    const a = row("a", 5, { title: "Bravo" });
    const b = row("b", 5, { title: "Alpha" });
    expect(needsAction([a, b], NOW, 60).map((i) => i.row.title)).toEqual(["Alpha", "Bravo"]);
  });
});

describe("horizonWeeks", () => {
  it("puts everything overdue in this week and splits soon from later", () => {
    const buckets = horizonWeeks(
      [row("overdue", -40), row("thisWeek", 3), row("soon", 30), row("later", 80)],
      NOW,
      60
    );

    expect(buckets).toHaveLength(13);
    expect(buckets[0]).toMatchObject({ overdue: 1, soon: 1, later: 0, total: 2 });
    expect(buckets[4]).toMatchObject({ soon: 1, total: 1 });
    expect(buckets[11]).toMatchObject({ later: 1, total: 1 });
  });

  it("ignores anything past the horizon", () => {
    const buckets = horizonWeeks([row("far", 91), row("edge", 90)], NOW, 60);
    expect(buckets.reduce((sum, b) => sum + b.total, 0)).toBe(1);
  });

  it("starts each bucket seven days after the last, from today", () => {
    const buckets = horizonWeeks([], NOW, 60);
    expect(buckets[0].start.toISOString()).toBe("2026-12-10T00:00:00.000Z");
    expect(buckets[1].start.toISOString()).toBe("2026-12-17T00:00:00.000Z");
  });
});

describe("busiestWeek", () => {
  it("only calls out a week that is genuinely busy", () => {
    const quiet = horizonWeeks([row("a", 3), row("b", 4)], NOW, 60);
    expect(busiestWeek(quiet)).toBeNull();

    const busy = horizonWeeks([row("a", 3), row("b", 4), row("c", 5)], NOW, 60);
    expect(busiestWeek(busy)?.index).toBe(0);
  });
});

describe("nextAlertRun", () => {
  it("is today's 07:00 UTC run before it fires, tomorrow's after", () => {
    expect(nextAlertRun(new Date("2026-12-10T06:59:00Z")).toISOString()).toBe(
      "2026-12-10T07:00:00.000Z"
    );
    expect(nextAlertRun(new Date("2026-12-10T09:00:00Z")).toISOString()).toBe(
      "2026-12-11T07:00:00.000Z"
    );
  });
});
