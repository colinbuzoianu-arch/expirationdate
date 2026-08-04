import { describe, it, expect } from "vitest";
import { parseIsoDuration, nextCycle } from "@/lib/domain/recurrence";

describe("parseIsoDuration", () => {
  it("parses whole years", () => {
    expect(parseIsoDuration("P1Y")).toEqual({ years: 1, months: 0, days: 0 });
  });

  it("parses months", () => {
    expect(parseIsoDuration("P6M")).toEqual({ years: 0, months: 6, days: 0 });
  });

  it("parses days", () => {
    expect(parseIsoDuration("P90D")).toEqual({ years: 0, months: 0, days: 90 });
  });

  it("parses combined units", () => {
    expect(parseIsoDuration("P1Y6M")).toEqual({ years: 1, months: 6, days: 0 });
  });

  it("parses a multi-year duration", () => {
    expect(parseIsoDuration("P3Y")).toEqual({ years: 3, months: 0, days: 0 });
  });

  it.each(["", "P", "1Y", "P1", "garbage", "P1Z", "PY"])(
    "rejects malformed input %j loudly instead of returning a silent zero",
    (input) => {
      expect(() => parseIsoDuration(input)).toThrow();
    }
  );
});

describe("nextCycle", () => {
  it("advances by a year", () => {
    expect(nextCycle(new Date("2026-08-04T00:00:00Z"), "P1Y")).toEqual(
      new Date("2027-08-04T00:00:00Z")
    );
  });

  it("advances by months, rolling over the year boundary", () => {
    expect(nextCycle(new Date("2026-11-15T00:00:00Z"), "P3M")).toEqual(
      new Date("2027-02-15T00:00:00Z")
    );
  });

  it("advances by days, rolling over month lengths correctly", () => {
    expect(nextCycle(new Date("2026-08-04T00:00:00Z"), "P90D")).toEqual(
      new Date("2026-11-02T00:00:00Z")
    );
  });

  it("advances a multi-year recurrence", () => {
    expect(nextCycle(new Date("2026-08-04T00:00:00Z"), "P3Y")).toEqual(
      new Date("2029-08-04T00:00:00Z")
    );
  });

  it("never returns the same date for a non-zero recurrence", () => {
    const start = new Date("2026-08-04T00:00:00Z");
    expect(nextCycle(start, "P1Y").getTime()).not.toBe(start.getTime());
  });

  it("propagates a malformed recurrence instead of silently no-op'ing", () => {
    expect(() => nextCycle(new Date("2026-08-04T00:00:00Z"), "bogus")).toThrow();
  });
});
