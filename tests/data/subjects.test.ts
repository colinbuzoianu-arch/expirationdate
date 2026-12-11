import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/auth/ctx";

const mockGroupBy = vi.fn();
vi.mock("@/lib/db", () => ({ db: { obligation: { groupBy: mockGroupBy } } }));

const { listSubjects } = await import("@/lib/data/subjects");

const ctx = { tenantId: "tenant-A", expiringSoonDays: 60 } as Ctx;
const DAY = 86_400_000;
const inDays = (n: number) => new Date(Date.now() + n * DAY);

beforeEach(() => mockGroupBy.mockReset());

describe("subjects", () => {
  it("groups inside the caller's tenant and searches by label", async () => {
    mockGroupBy.mockResolvedValue([]);
    await listSubjects(ctx, "stiv");
    expect(mockGroupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        by: ["subjectType", "subjectLabel"],
        where: { tenantId: "tenant-A", subjectLabel: { contains: "stiv", mode: "insensitive" } },
      })
    );
  });

  it("takes each subject's status from its soonest date, and orders people first, worst first", async () => {
    mockGroupBy.mockResolvedValue([
      { subjectType: "ASSET", subjectLabel: "Pod rulant", _count: { _all: 2 }, _min: { validUntil: inDays(200) } },
      { subjectType: "ASSET", subjectLabel: "Stivuitor", _count: { _all: 3 }, _min: { validUntil: inDays(-4) } },
      { subjectType: "PERSON", subjectLabel: "Gabriel Toma", _count: { _all: 1 }, _min: { validUntil: inDays(10) } },
    ]);

    const subjects = await listSubjects(ctx);

    expect(subjects.map((s) => [s.label, s.status, s.count])).toEqual([
      ["Gabriel Toma", "soon", 1],
      ["Stivuitor", "overdue", 3],
      ["Pod rulant", "valid", 2],
    ]);
  });
});
