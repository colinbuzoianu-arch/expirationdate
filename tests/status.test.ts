import { describe, it, expect } from "vitest";
import { deriveStatus, statusDateRange } from "@/lib/domain/status";

describe("deriveStatus", () => {
  const now = new Date("2026-08-04T15:30:00Z");

  it("is overdue when validUntil is before today", () => {
    expect(deriveStatus(new Date("2026-08-03T00:00:00Z"), now, 60)).toBe("overdue");
  });

  it("is overdue for a date the instant before midnight yesterday, not just 'sometime yesterday'", () => {
    expect(deriveStatus(new Date("2026-08-03T23:59:59Z"), now, 60)).toBe("overdue");
  });

  it("is soon (not overdue) when validUntil is today, regardless of the hour on either side", () => {
    expect(deriveStatus(new Date("2026-08-04T00:00:00Z"), now, 60)).toBe("soon");
    expect(deriveStatus(new Date("2026-08-04T23:59:00Z"), now, 60)).toBe("soon");
  });

  it("is not fooled by a `now` with a late time of day into flipping today to overdue", () => {
    const lateNow = new Date("2026-08-04T23:00:00Z");
    expect(deriveStatus(new Date("2026-08-04T01:00:00Z"), lateNow, 60)).toBe("soon");
  });

  it("is soon at exactly the expiringSoonDays boundary, inclusive", () => {
    // 2026-08-04 + 60 days = 2026-10-03
    expect(deriveStatus(new Date("2026-10-03T00:00:00Z"), now, 60)).toBe("soon");
  });

  it("is valid just past the boundary", () => {
    // 2026-08-04 + 61 days = 2026-10-04
    expect(deriveStatus(new Date("2026-10-04T00:00:00Z"), now, 60)).toBe("valid");
  });

  it("respects a per-tenant threshold different from the 60-day default", () => {
    expect(deriveStatus(new Date("2026-08-14T00:00:00Z"), now, 7)).toBe("valid");
    expect(deriveStatus(new Date("2026-08-11T00:00:00Z"), now, 7)).toBe("soon");
  });
});

describe("statusDateRange", () => {
  const now = new Date("2026-08-04T15:30:00Z");
  const expiringSoonDays = 60;

  const boundaryDates = [
    new Date("2026-08-03T00:00:00Z"), // overdue
    new Date("2026-08-04T12:00:00Z"), // soon (today, mid-day timestamp)
    new Date("2026-10-03T00:00:00Z"), // soon (boundary)
    new Date("2026-10-04T00:00:00Z"), // valid
  ];

  it.each(boundaryDates)(
    "agrees with deriveStatus for %s",
    (validUntil) => {
      const status = deriveStatus(validUntil, now, expiringSoonDays);
      const range = statusDateRange(status, now, expiringSoonDays);

      if (range.gte) expect(validUntil.getTime()).toBeGreaterThanOrEqual(range.gte.getTime());
      if (range.lt) expect(validUntil.getTime()).toBeLessThan(range.lt.getTime());
      if (range.lte) expect(validUntil.getTime()).toBeLessThanOrEqual(range.lte.getTime());
    }
  );

  it("produces three ranges that partition time with no gap or overlap", () => {
    const overdue = statusDateRange("overdue", now, expiringSoonDays);
    const soon = statusDateRange("soon", now, expiringSoonDays);
    const valid = statusDateRange("valid", now, expiringSoonDays);

    expect(overdue.lt).toEqual(soon.gte);
    expect(soon.lt).toEqual(valid.gte);
  });
});
