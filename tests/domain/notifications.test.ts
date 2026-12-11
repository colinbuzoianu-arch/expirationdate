import { describe, expect, it } from "vitest";
import { buildNotifications, lastSeenOrDefault, unreadCount } from "@/lib/domain/notifications";

const NOW = new Date("2026-12-11T10:00:00Z");
const DAY = 86_400_000;
const on = (days: number) => new Date(Date.UTC(2026, 11, 11) + days * DAY);
const ob = (id: string, days: number) => ({ id, title: `Obligation ${id}`, type: "TRAINING" as const, validUntil: on(days) });

describe("the bell", () => {
  const base = {
    mine: [ob("over", -3), ob("soon", 4), ob("later", 30)],
    unassigned: [ob("orphan", 2)],
    assignedToMe: [
      { obligationId: "x", title: "X", type: "PPE" as const, validUntil: on(90), at: new Date(NOW.getTime() - 2 * DAY), actorName: "Elena" },
      { obligationId: "x", title: "X", type: "PPE" as const, validUntil: on(90), at: new Date(NOW.getTime() - 9 * DAY), actorName: "Victor" },
    ],
    lastSeen: new Date(NOW.getTime() - 3.5 * DAY),
    now: NOW,
  };

  it("tells an owner about their overdue and due-within-a-week items only", () => {
    const list = buildNotifications({ ...base, isAdmin: false });
    expect(list.map((n) => n.id).sort()).toEqual(["assigned:x", "dueSoon:soon", "overdue:over"]);
  });

  it("tells admins about urgent obligations nobody owns", () => {
    const list = buildNotifications({ ...base, isAdmin: true });
    expect(list.map((n) => n.id)).toContain("unassigned:orphan");
  });

  it("keeps only the latest assignment of an obligation", () => {
    const list = buildNotifications({ ...base, isAdmin: false });
    const assigned = list.filter((n) => n.kind === "assigned");
    expect(assigned).toHaveLength(1);
    expect(assigned[0].actorName).toBe("Elena");
  });

  it("marks as new what became true after the list was last opened", () => {
    const list = buildNotifications({ ...base, isAdmin: false });
    const byId = Object.fromEntries(list.map((n) => [n.id, n.isNew]));
    expect(byId["overdue:over"]).toBe(true); // lapsed 3 days ago, seen 3.5 days ago
    expect(byId["assigned:x"]).toBe(true); // assigned 2 days ago
    expect(byId["dueSoon:soon"]).toBe(true); // entered the 7-day window 3 days ago
    expect(unreadCount(buildNotifications({ ...base, isAdmin: false, lastSeen: NOW }))).toBe(0);
  });

  it("treats a missing or broken cookie as 'seen a week ago'", () => {
    expect(lastSeenOrDefault(undefined, NOW).getTime()).toBe(NOW.getTime() - 7 * DAY);
    expect(lastSeenOrDefault("garbage", NOW).getTime()).toBe(NOW.getTime() - 7 * DAY);
    expect(lastSeenOrDefault("2099-01-01T00:00:00Z", NOW).getTime()).toBe(NOW.getTime() - 7 * DAY);
    expect(lastSeenOrDefault("2026-12-10T08:00:00.000Z", NOW).toISOString()).toBe("2026-12-10T08:00:00.000Z");
  });
});
