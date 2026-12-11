import { describe, expect, it } from "vitest";
import { calendarToken, verifyCalendarToken } from "@/lib/calendar/token";
import { digestToken } from "@/lib/digest/token";

const KEY = "a-long-random-cron-secret";
const PAYLOAD = { userId: "user-1", tenantId: "tenant-A", scope: "mine" as const, nonce: "n0nce" };

describe("calendar feed tokens", () => {
  it("round-trips", () => {
    expect(verifyCalendarToken(calendarToken(PAYLOAD, KEY), KEY)).toEqual(PAYLOAD);
  });

  it("is URL-safe, so it can sit in a path segment", () => {
    expect(calendarToken(PAYLOAD, KEY)).toMatch(/^[A-Za-z0-9_.-]+$/);
  });

  it("rejects a swapped tenant or scope", () => {
    const [, sig] = calendarToken(PAYLOAD, KEY).split(".");
    const other = calendarToken({ ...PAYLOAD, tenantId: "tenant-B", scope: "all" }, KEY).split(".")[0];
    expect(verifyCalendarToken(`${other}.${sig}`, KEY)).toBeNull();
  });

  it("rejects another secret, garbage, and a digest token replayed as a calendar token", () => {
    expect(verifyCalendarToken(calendarToken(PAYLOAD, "other"), KEY)).toBeNull();
    expect(verifyCalendarToken("x.y", KEY)).toBeNull();
    expect(verifyCalendarToken("", KEY)).toBeNull();
    expect(verifyCalendarToken(digestToken("user-1", KEY), KEY)).toBeNull();
  });

  it("is invalid, not a crash, when no secret is configured", () => {
    const saved = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    expect(verifyCalendarToken(calendarToken(PAYLOAD, KEY))).toBeNull();
    process.env.CRON_SECRET = saved;
  });
});
