import { describe, it, expect } from "vitest";
import { reminderEmail, overdueEmail, overdueRepeatEmail } from "@/lib/email/templates";

const BASE = {
  obligationId: "obl_1",
  title: "Fire extinguisher inspection",
  validUntil: new Date(Date.UTC(2026, 9, 4)),
  legalBasis: "Legea 307/2006 art. 12",
  daysUntilExpiry: 60,
};

describe("reminderEmail", () => {
  it("matches the exact subject format", () => {
    const { subject } = reminderEmail(BASE);
    expect(subject).toBe("[GED] Fire extinguisher inspection expires in 60 days");
  });

  it("includes the legal basis and a link to the obligation", () => {
    const { html } = reminderEmail(BASE);
    expect(html).toContain("Legea 307/2006 art. 12");
    expect(html).toContain("/dashboard/obligations/obl_1");
    expect(html).toContain("2026-10-04");
  });

  it("omits the legal basis line when there is none", () => {
    const { html } = reminderEmail({ ...BASE, legalBasis: null });
    expect(html).not.toContain("Legal basis:");
  });

  it("escapes HTML in the obligation title", () => {
    const { html } = reminderEmail({ ...BASE, title: "<script>alert(1)</script>" });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("overdueEmail", () => {
  it("matches the exact subject format", () => {
    const { subject } = overdueEmail(BASE);
    expect(subject).toBe("[GED] OVERDUE: Fire extinguisher inspection expired on 2026-10-04");
  });
});

describe("overdueRepeatEmail", () => {
  it("matches the exact subject format", () => {
    const { subject } = overdueRepeatEmail({ ...BASE, daysOverdue: 14 });
    expect(subject).toBe("[GED] Still overdue: Fire extinguisher inspection (14 days past expiry)");
  });
});
