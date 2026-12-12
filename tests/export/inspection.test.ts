import { describe, expect, it } from "vitest";
import { createZip, crc32 } from "@/lib/export/zip";
import { buildInspectionPack, computeReadiness, packFileName, safeSegment } from "@/lib/export/inspection";

/** The names in a ZIP's central directory — enough to check the layout. */
function zipNames(zip: Uint8Array): string[] {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const end = zip.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let p = view.getUint32(end + 16, true);
  const names: string[] = [];
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(p, true)).toBe(0x02014b50);
    const len = view.getUint16(p + 28, true);
    names.push(new TextDecoder().decode(zip.subarray(p + 46, p + 46 + len)));
    p += 46 + len + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
  }
  return names;
}

describe("zip", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("writes UTF-8 names, de-duplicates them, and strips path tricks", () => {
    const zip = createZip([
      { name: "03-dovezi/Ștampilă — Hală.pdf", data: "a" },
      { name: "03-dovezi/Ștampilă — Hală.pdf", data: "b" },
      { name: "../../etc/passwd", data: "x" },
    ]);
    expect(zipNames(zip)).toEqual(["03-dovezi/Ștampilă — Hală.pdf", "03-dovezi/Ștampilă — Hală (2).pdf", "etc/passwd"]);
  });
});

const day = (s: string) => new Date(`${s}T00:00:00Z`);
const obligations = [
  { title: "Verificare ISCIR", subjectLabel: "Recipient PR-02", validUntil: day("2026-12-03"), status: "overdue" as const,
    evidence: [{ fileName: "pv-iscir.pdf", uploadedAt: day("2025-11-01"), sha256: "4b81de99", bytes: new Uint8Array([1, 2, 3]) }] },
  { title: "Stingătoare", subjectLabel: "Hala 1", validUntil: day("2027-05-01"), status: "valid" as const,
    evidence: [{ fileName: "raport.pdf", uploadedAt: day("2026-05-01"), sha256: null, bytes: null }] },
  { title: "Instruire: SSM", subjectLabel: "Depozit / rampa", validUntil: day("2027-01-10"), status: "soon" as const, evidence: [] },
];

describe("inspection pack", () => {
  it("counts readiness and lists what to fix", () => {
    const r = computeReadiness(obligations.map((o) => ({ ...o, evidenceCount: o.evidence.length })));
    expect(r).toMatchObject({ total: 3, valid: 1, soon: 1, overdue: 1, withoutEvidence: 1 });
    expect(r.overdueItems[0].title).toBe("Verificare ISCIR");
    expect(r.missingItems[0].title).toBe("Instruire: SSM");
  });

  it("lays out the pack in the user's language, one folder per obligation", () => {
    const { zip, fileName } = buildInspectionPack({
      locale: "ro",
      tenantName: "Metalica Vest SRL",
      now: day("2026-12-12"),
      obligations,
      registerCsv: "csv",
      report: { bytes: new Uint8Array([37, 80, 68, 70]), extension: "pdf" },
    });
    expect(fileName).toBe("pachet-inspectie-metalica-vest-srl-2026-12-12.zip");
    expect(zipNames(zip)).toEqual([
      "00-citeste-ma.txt",
      "01-registru.csv",
      "02-raport-audit.pdf",
      "03-dovezi/1 Verificare ISCIR — Recipient PR-02/pv-iscir.pdf",
      "03-dovezi/index-dovezi.csv",
    ]);
    const text = new TextDecoder().decode(zip);
    expect(text).toContain("Obligații: 3 — în termen 1, expiră curând 1, expirate 1. Fără dovadă atașată: 1.");
    expect(text).toContain("Dovezi care nu au putut fi incluse: 1");
    expect(text).toMatch(/raport\.pdf,2026-05-01,,nu/);
  });

  it("uses placeholders in the sandbox, and German names for German users", () => {
    const { zip } = buildInspectionPack({
      locale: "de",
      tenantName: "Metallbau Weber GmbH",
      now: day("2026-12-12"),
      obligations,
      registerCsv: "csv",
      report: { bytes: "<html>", extension: "html" },
      placeholder: "Sandbox",
    });
    const names = zipNames(zip);
    expect(names).toContain("02-pruefbericht.html");
    expect(names).toContain("03-nachweise/3 Stingătoare — Hala 1/raport.pdf.txt");
    expect(names[0]).toBe("00-lies-mich.txt");
  });

  it("makes names safe on every operating system", () => {
    expect(safeSegment('Instruire: SSM / "rampa" * ?.')).toBe("Instruire SSM rampa");
    expect(packFileName("de", "Müller & Söhne GmbH", day("2026-01-02"))).toBe("pruefungspaket-muller-sohne-gmbh-2026-01-02.zip");
  });
});
