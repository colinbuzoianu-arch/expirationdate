import { describe, it, expect } from "vitest";
import { evidencePath } from "@/lib/storage/paths";

const TENANT = "tenant_abc123";
const OBLIGATION = "obl_xyz789";
const FILE_ID = "file-uuid-111";

describe("evidencePath", () => {
  it("builds the tenant/obligation/fileId-filename convention", () => {
    const path = evidencePath(TENANT, OBLIGATION, FILE_ID, "certificate.pdf");
    expect(path).toBe(`tenants/${TENANT}/obligations/${OBLIGATION}/${FILE_ID}-certificate.pdf`);
  });

  it("preserves a normal safe filename unchanged", () => {
    const path = evidencePath(TENANT, OBLIGATION, FILE_ID, "ISCIR-report_2026.PDF");
    expect(path).toContain("ISCIR-report_2026.PDF");
  });

  it("replaces spaces and other unsafe characters with underscores", () => {
    const path = evidencePath(TENANT, OBLIGATION, FILE_ID, "my certificate (final).pdf");
    expect(path).toBe(`tenants/${TENANT}/obligations/${OBLIGATION}/${FILE_ID}-my_certificate__final_.pdf`);
  });

  it("strips unicode/diacritics rather than passing them through raw", () => {
    const path = evidencePath(TENANT, OBLIGATION, FILE_ID, "certificat-română-ș.pdf");
    expect(path).not.toMatch(/[ăâîșț]/i);
    expect(path).toMatch(/^tenants\//);
  });

  it("neutralises path traversal by stripping every slash from the filename", () => {
    // Periods surviving (".." with no slashes) is harmless — there's no
    // separator left for a storage backend to interpret as "up a directory."
    // What actually matters: no slash survives, so the filename can never
    // introduce an extra path segment.
    const path = evidencePath(TENANT, OBLIGATION, FILE_ID, "../../etc/passwd");
    expect(path).not.toContain("/etc/passwd");
    const segments = path.split("/");
    expect(segments).toHaveLength(5); // tenants, tenantId, obligations, obligationId, fileId-filename
  });

  it("truncates a very long filename to 100 characters", () => {
    const longName = `${"a".repeat(300)}.pdf`;
    const path = evidencePath(TENANT, OBLIGATION, FILE_ID, longName);
    const finalSegment = path.split("/").pop()!;
    const filenamePart = finalSegment.slice(FILE_ID.length + 1); // strip "fileId-"
    expect(filenamePart.length).toBeLessThanOrEqual(100);
  });

  it("never produces more than one path segment for the filename portion", () => {
    const path = evidencePath(TENANT, OBLIGATION, FILE_ID, "a/b/c/d.pdf");
    const segments = path.split("/");
    expect(segments).toHaveLength(5);
    expect(segments[4]).toBe(`${FILE_ID}-a_b_c_d.pdf`);
  });

  it("is deterministic for the same inputs", () => {
    const a = evidencePath(TENANT, OBLIGATION, FILE_ID, "same.pdf");
    const b = evidencePath(TENANT, OBLIGATION, FILE_ID, "same.pdf");
    expect(a).toBe(b);
  });
});
