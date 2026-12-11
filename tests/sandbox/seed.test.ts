// The sandbox is a public, logged-out walkthrough: if its seed is wrong,
// nobody gets an error — a visitor just sees a register that doesn't look
// like a real one. These tests pin the things that make it convincing.
import { describe, it, expect } from "vitest";
import { buildSeed, SANDBOX_VERSION } from "@/lib/sandbox/seed";
import { deriveStatus } from "@/lib/domain/status";
import type { Locale } from "@/lib/i18n";

const LOCALES: Locale[] = ["ro", "de", "en"];

/** ă â î ș ț and their capitals — letters only Romanian uses. */
const ROMANIAN_LETTERS = /[ăâîșțĂÂÎȘȚ]/;

const NOW = new Date("2026-06-15T10:00:00Z");

function statusesOf(locale: Locale) {
  const state = buildSeed(locale, NOW);
  const counts = { valid: 0, soon: 0, overdue: 0 };
  for (const o of state.obligations) {
    counts[deriveStatus(new Date(`${o.validUntil}T00:00:00Z`), NOW, state.tenant.expiringSoonDays)] += 1;
  }
  return counts;
}

describe.each(LOCALES)("buildSeed(%s)", (locale) => {
  const state = buildSeed(locale, NOW);

  it("stamps its version and its own locale, so a stale or foreign state reseeds", () => {
    expect(state.version).toBe(SANDBOX_VERSION);
    expect(state.locale).toBe(locale);
    expect(state.seededOn).toBe("2026-06-15");
  });

  it("lands a visitor on a register with red, amber and green in it", () => {
    const counts = statusesOf(locale);
    expect(counts.overdue).toBeGreaterThan(0);
    expect(counts.soon).toBeGreaterThan(0);
    expect(counts.valid).toBeGreaterThan(counts.soon);
  });

  it("has the richness of a real register: ~28 rows, two sites, evidence, documents, audit, alerts", () => {
    expect(state.obligations.length).toBe(28);
    expect(state.sites.length).toBe(2);
    expect(state.members.length).toBeGreaterThanOrEqual(4);
    expect(state.obligations.some((o) => o.evidence.length > 0)).toBe(true);
    expect(state.obligations.some((o) => o.documents.length > 0)).toBe(true);
    expect(state.obligations.some((o) => o.audit.length > 0)).toBe(true);
    expect(state.obligations.some((o) => o.alerts.length > 0)).toBe(true);
  });

  it("starts as ADMIN with the register builder unrun", () => {
    expect(state.role).toBe("ADMIN");
    expect(state.intakeAnswers).toBeNull();
  });

  it("writes every date relative to now, never a baked-in calendar year", () => {
    for (const o of state.obligations) {
      expect(o.validUntil).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const years = Number(o.validUntil.slice(0, 4));
      expect(years).toBeGreaterThanOrEqual(2026);
      expect(years).toBeLessThanOrEqual(2028);
    }
  });

  it("has no health or medical content — GED stores dates, never health detail", () => {
    const text = JSON.stringify(state).toLowerCase();
    for (const term of [
      "vorsorge",
      "arbeitsmedizin",
      "betriebsarzt",
      "g-untersuchung",
      "eignungsuntersuchung",
      "fisa de aptitudine",
      "aptitudine",
      "medical examination",
      "fitness for work",
    ]) {
      expect(text).not.toContain(term);
    }
  });
});

describe("the Romanian sandbox", () => {
  const state = buildSeed("ro", NOW);

  it("is still Metalica Vest SRL, a Romanian tenant", () => {
    expect(state.tenant.name).toBe("Metalica Vest SRL");
    expect(state.tenant.country).toBe("RO");
    expect(state.tenant.alertRecipient).toBe("ssm@metalicavest.ro");
  });
});

describe.each(["de", "en"] as Locale[])("the %s sandbox", (locale) => {
  const state = buildSeed(locale, NOW);

  it("is the same German tenant, so the DE catalogue and DE templates apply", () => {
    expect(state.tenant.name).toBe("Metallbau Weber GmbH");
    expect(state.tenant.country).toBe("DE");
    expect(state.sites.map((s) => s.name)).toEqual(["Werk Augsburg", "Lager Gersthofen"]);
  });

  it("cites real German law on every row that has a legal basis", () => {
    const bases = state.obligations.map((o) => o.legalBasis).filter((b): b is string => !!b && b !== "—");
    expect(bases.length).toBeGreaterThan(20);
    for (const basis of bases) {
      expect(basis).toMatch(
        /ArbSchG|DGUV|BetrSichV|GefStoffV|ASR |REACH|DIN |VDE|ISO 45001|PSA-Benutzungsverordnung|TRBS/
      );
    }
    // Nothing Romanian may survive the copy: no HG/ISCIR citations here.
    expect(bases.join(" ")).not.toMatch(/HG \d|ISCIR|Legea|OMAI|PT [A-Z]/);
  });

  it("renders no Romanian text", () => {
    const strings = JSON.stringify(state);
    expect(ROMANIAN_LETTERS.test(strings)).toBe(false);
  });

  it("keeps the same obligation ids as its sibling, so a link survives a language switch", () => {
    const other = buildSeed(locale === "de" ? "en" : "de", NOW);
    expect(state.obligations.map((o) => o.id)).toEqual(other.obligations.map((o) => o.id));
  });
});

describe("the English sandbox specifically", () => {
  const en = buildSeed("en", NOW);
  const de = buildSeed("de", NOW);

  it("translates the human-readable text but keeps German legal references", () => {
    const first = en.obligations.find((o) => o.id === "ob-01")!;
    expect(first.title).toContain("Annual safety briefing");
    expect(first.title).toContain("ArbSchG");
    expect(first.legalBasis).toBe(de.obligations.find((o) => o.id === "ob-01")!.legalBasis);
  });

  it("keeps German proper nouns as they are", () => {
    expect(en.members.map((m) => m.name)).toEqual(de.members.map((m) => m.name));
    expect(en.sites).toEqual(de.sites);
  });

  it("is not a different company from the German one", () => {
    expect(en.tenant.name).toBe(de.tenant.name);
  });
});

describe("the seed for today's features", () => {
  for (const locale of ["ro", "de", "en"] as const) {
    it(`gives the first manager a recent hand-over from the admin (${locale})`, () => {
      const state = buildSeed(locale);
      const admin = state.members.find((m) => m.role === "ADMIN")!;
      const manager = state.members.find((m) => m.role === "MANAGER")!;
      const handOvers = state.obligations.flatMap((o) =>
        o.audit.filter((a) => a.assignedTo === manager.id).map((a) => ({ o, a }))
      );
      expect(handOvers).toHaveLength(1);
      expect(handOvers[0].a.actor).toBe(admin.name);
      expect(handOvers[0].o.ownerId).toBe(manager.id);
      expect(state.notifSeenAt).toBeNull();
    });
  }
});
