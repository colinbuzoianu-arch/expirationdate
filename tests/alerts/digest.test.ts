import { describe, expect, it, vi } from "vitest";
import {
  buildDigests,
  isDigestDay,
  isoWeekKey,
  sendWeeklyDigests,
  type Digest,
  type DigestDeps,
} from "@/lib/alerts/digest";
import type { DigestItem, DigestTenant } from "@/lib/data/digest";

const MONDAY = new Date("2026-12-14T07:00:00Z"); // 09:00 in Timișoara
const DAY = 86_400_000;

function item(id: string, days: number, ownerId: string | null): DigestItem {
  return {
    id,
    title: `Obligation ${id}`,
    type: "TRAINING",
    subjectLabel: "Hala 1",
    siteName: null,
    validUntil: new Date(MONDAY.getTime() + days * DAY),
    ownerId,
  };
}

function tenant(overrides: Partial<DigestTenant> = {}): DigestTenant {
  return {
    id: "t1",
    name: "Metalica Vest SRL",
    locale: "ro",
    expiringSoonDays: 60,
    members: [
      { userId: "admin", email: "admin@mv.ro", name: "Elena", role: "ADMIN" },
      { userId: "mgr", email: "mgr@mv.ro", name: "Victor", role: "MANAGER" },
      { userId: "idle", email: "idle@mv.ro", name: null, role: "VIEWER" },
    ],
    items: [
      item("over-mgr", -5, "mgr"),
      item("soon-mgr", 10, "mgr"),
      item("soon-admin", 3, "admin"),
      item("nobody", 20, null),
    ],
    ...overrides,
  };
}

describe("who gets which digest", () => {
  const digests = buildDigests([tenant()], MONDAY);
  const by = (id: string) => digests.find((d) => d.userId === id);

  it("splits an owner's items into overdue and coming up", () => {
    expect(by("mgr")?.overdue.map((i) => i.id)).toEqual(["over-mgr"]);
    expect(by("mgr")?.soon.map((i) => i.id)).toEqual(["soon-mgr"]);
  });

  it("gives unassigned items to admins only", () => {
    expect(by("admin")?.unassigned.map((i) => i.id)).toEqual(["nobody"]);
    expect(by("mgr")?.unassigned).toEqual([]);
  });

  it("sends nothing to someone with nothing to do", () => {
    expect(by("idle")).toBeUndefined();
  });

  it("still writes to an admin who owns nothing, when something is unassigned", () => {
    const only = buildDigests([tenant({ items: [item("nobody", 20, null)] })], MONDAY);
    expect(only.map((d) => d.userId)).toEqual(["admin"]);
  });

  it("carries the tenant's language", () => {
    expect(buildDigests([tenant({ locale: "de" })], MONDAY).every((d) => d.locale === "de")).toBe(true);
  });
});

describe("when the digest runs", () => {
  it("runs on Monday morning, Romanian time", () => {
    expect(isDigestDay(MONDAY)).toBe(true);
    expect(isDigestDay(new Date("2026-12-15T07:00:00Z"))).toBe(false);
  });

  it("uses the Romanian calendar date, not UTC, near midnight", () => {
    // Sunday 23:30 UTC is already Monday 01:30 in Timișoara.
    expect(isDigestDay(new Date("2026-12-13T23:30:00Z"))).toBe(true);
  });

  it("keys the week by ISO week", () => {
    expect(isoWeekKey(MONDAY)).toBe("2026-W51");
    expect(isoWeekKey(new Date("2027-01-04T07:00:00Z"))).toBe("2027-W01");
    // 1 Jan 2027 is a Friday: it belongs to the last ISO week of 2026.
    expect(isoWeekKey(new Date("2027-01-01T07:00:00Z"))).toBe("2026-W53");
  });
});

function deps(overrides: Partial<DigestDeps> = {}): DigestDeps & { sent: Digest[] } {
  const sent: Digest[] = [];
  return {
    sent,
    loadTenants: async () => [tenant()],
    wasSent: async () => false,
    isOptedOut: async () => false,
    send: async (d) => {
      sent.push(d);
    },
    record: async () => {},
    ...overrides,
  };
}

describe("a digest run", () => {
  it("does nothing on other days unless forced", async () => {
    const d = deps();
    const tuesday = new Date("2026-12-15T07:00:00Z");
    expect((await sendWeeklyDigests(tuesday, d)).ran).toBe(false);
    expect(d.sent).toHaveLength(0);
    expect((await sendWeeklyDigests(tuesday, d, { force: true })).sent).toBe(2);
  });

  it("sends once per person per week and records each send", async () => {
    const record = vi.fn(async () => {});
    const d = deps({ record });
    const summary = await sendWeeklyDigests(MONDAY, d);
    expect(summary).toMatchObject({ ran: true, week: "2026-W51", sent: 2, errors: 0 });
    expect(record).toHaveBeenCalledTimes(2);
  });

  it("skips people already sent this week and people who opted out", async () => {
    const d = deps({
      wasSent: async (_t, userId) => userId === "admin",
      isOptedOut: async (userId) => userId === "mgr",
    });
    const summary = await sendWeeklyDigests(MONDAY, d);
    expect(summary).toMatchObject({ sent: 0, skippedAlreadySent: 1, skippedOptOut: 1 });
  });

  it("keeps going when one send fails, and doesn't record the failed one", async () => {
    const record = vi.fn(async () => {});
    const d = deps({
      record,
      send: async (digest) => {
        if (digest.userId === "admin") throw new Error("SMTP down");
      },
    });
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const summary = await sendWeeklyDigests(MONDAY, d);
    errorSpy.mockRestore();
    expect(summary).toMatchObject({ sent: 1, errors: 1 });
    expect(record).toHaveBeenCalledTimes(1);
  });
});

describe("the digest email", () => {
  it("escapes what users typed and carries the unsubscribe link", async () => {
    const { digestEmail } = await import("@/lib/email/digest");
    const [digest] = buildDigests(
      [
        tenant({
          name: "Acme <b>& Co</b>",
          items: [{ ...item("x", 5, "mgr"), title: '<script>alert("x")</script>' }],
        }),
      ],
      MONDAY
    );
    const { html, subject } = digestEmail(digest, MONDAY, "https://ged.test/digest/unsubscribe?token=abc");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<b>& Co</b>");
    expect(html).toContain("https://ged.test/digest/unsubscribe?token=abc");
    expect(subject).toContain("Acme <b>& Co</b>"); // a subject line is plain text, not HTML
  });
});
