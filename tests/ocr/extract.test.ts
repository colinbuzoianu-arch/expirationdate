import { describe, it, expect } from "vitest";
import { buildPrompt, parseExtractedFields } from "@/lib/ocr/extract";

describe("buildPrompt", () => {
  it("substitutes country, title, and legal basis into the template", () => {
    const prompt = buildPrompt({
      type: "ISCIR",
      title: "Pod rulant 5t — revizie ISCIR",
      country: "RO",
      legalBasis: "PT R1-2010 art. 46",
    });
    expect(prompt).toContain("The document is from RO");
    expect(prompt).toContain("Pod rulant 5t — revizie ISCIR");
    expect(prompt).toContain("PT R1-2010 art. 46");
  });

  it("falls back to a placeholder when legalBasis is missing (manually-created obligations have none)", () => {
    const prompt = buildPrompt({ type: "CUSTOM", title: "Some manual obligation", country: "DE" });
    expect(prompt).toContain("(unspecified)");
  });

  it("preserves the exact required-fields JSON shape and rules verbatim", () => {
    const prompt = buildPrompt({ type: "TRAINING", title: "x", country: "RO" });
    expect(prompt).toContain('"validUntil": "YYYY-MM-DD or null if not found"');
    expect(prompt).toContain('"confidence": "high if dates are clearly printed');
    expect(prompt).toContain("Never invent");
    expect(prompt).toContain("valabil până la");
    expect(prompt).toContain("gültig bis");
    expect(prompt).toContain("Return ONLY valid JSON, no preamble.");
  });

  it("includes the real ISCIR proces-verbal wording for the due date, not just the generic phrases", () => {
    // Added after seeing an actual RO ISCIR form: it says "Scadenţa
    // următoarei verificări se fixează la data de...", not "termen de
    // verificare" or "data următoarei verificări" — those are close but
    // not what the real document says.
    const prompt = buildPrompt({ type: "ISCIR", title: "x", country: "RO" });
    expect(prompt).toContain("scadenţa următoarei verificări");
  });
});

describe("parseExtractedFields — happy path", () => {
  it("parses a complete, well-formed response", () => {
    const result = parseExtractedFields(
      JSON.stringify({
        validUntil: "2027-08-15",
        issuedOn: "2025-08-15",
        issuer: "ISCIR — Inspecția Timiș",
        referenceNumber: "PV-2024-12345",
        confidence: "high",
        rawExcerpt: "Valabil până la 15.08.2027",
      })
    );
    expect(result).toEqual({
      validUntil: "2027-08-15",
      issuedOn: "2025-08-15",
      issuer: "ISCIR — Inspecția Timiș",
      referenceNumber: "PV-2024-12345",
      confidence: "high",
      rawExcerpt: "Valabil până la 15.08.2027",
    });
  });

  it("strips markdown code fences the model sometimes wraps JSON in despite instructions", () => {
    const result = parseExtractedFields('```json\n{"validUntil":"2027-01-01","confidence":"medium"}\n```');
    expect(result.validUntil).toBe("2027-01-01");
    expect(result.confidence).toBe("medium");
  });
});

describe("parseExtractedFields — missing fields", () => {
  it("maps missing optional fields to null rather than undefined or throwing", () => {
    const result = parseExtractedFields(JSON.stringify({ confidence: "low" }));
    expect(result.validUntil).toBeNull();
    expect(result.issuedOn).toBeNull();
    expect(result.issuer).toBeNull();
    expect(result.referenceNumber).toBeNull();
    expect(result.rawExcerpt).toBeNull();
  });

  it("treats explicit JSON null the same as an absent key", () => {
    const result = parseExtractedFields(
      JSON.stringify({ validUntil: null, issuer: null, confidence: "low" })
    );
    expect(result.validUntil).toBeNull();
    expect(result.issuer).toBeNull();
  });
});

describe("parseExtractedFields — confidence mapping (fail closed)", () => {
  it("passes through each of the three valid confidence values", () => {
    expect(parseExtractedFields(JSON.stringify({ confidence: "high" })).confidence).toBe("high");
    expect(parseExtractedFields(JSON.stringify({ confidence: "medium" })).confidence).toBe("medium");
    expect(parseExtractedFields(JSON.stringify({ confidence: "low" })).confidence).toBe("low");
  });

  it("downgrades an unrecognised confidence value to low, never upgrades", () => {
    expect(parseExtractedFields(JSON.stringify({ confidence: "very high" })).confidence).toBe("low");
    expect(parseExtractedFields(JSON.stringify({ confidence: "certain" })).confidence).toBe("low");
  });

  it("defaults to low when confidence is missing entirely", () => {
    expect(parseExtractedFields(JSON.stringify({ validUntil: "2027-01-01" })).confidence).toBe("low");
  });
});

describe("parseExtractedFields — date validation", () => {
  it("rejects a non-ISO date and returns null rather than passing it through", () => {
    const result = parseExtractedFields(
      JSON.stringify({ validUntil: "15.08.2027", confidence: "low" })
    );
    expect(result.validUntil).toBeNull();
  });

  it("accepts a well-formed ISO date", () => {
    const result = parseExtractedFields(
      JSON.stringify({ validUntil: "2027-08-15", confidence: "high" })
    );
    expect(result.validUntil).toBe("2027-08-15");
  });
});

describe("parseExtractedFields — rawExcerpt truncation", () => {
  it("truncates rawExcerpt to 200 characters", () => {
    const long = "a".repeat(500);
    const result = parseExtractedFields(JSON.stringify({ confidence: "low", rawExcerpt: long }));
    expect(result.rawExcerpt).toHaveLength(200);
  });
});

describe("parseExtractedFields — malformed responses fail loudly, not silently", () => {
  it("throws on non-JSON text", () => {
    expect(() => parseExtractedFields("I could not read this document.")).toThrow();
  });

  it("throws on a JSON array instead of an object", () => {
    expect(() => parseExtractedFields("[1, 2, 3]")).toThrow();
  });

  it("throws on a JSON primitive instead of an object", () => {
    expect(() => parseExtractedFields('"just a string"')).toThrow();
  });

  it("throws on empty input", () => {
    expect(() => parseExtractedFields("")).toThrow();
  });

  it("throws on truncated/invalid JSON", () => {
    expect(() => parseExtractedFields('{"validUntil": "2027-01-01"')).toThrow();
  });
});

describe("health data never comes out of a read", () => {
  it("adds the medical rule after the brief's verbatim prompt", () => {
    const prompt = buildPrompt({ type: "TRAINING", title: "x", country: "RO" });
    expect(prompt).toContain("Return ONLY valid JSON, no preamble.");
    expect(prompt).toContain('"isMedical": true');
    expect(prompt).toContain("fișă de aptitudine");
    expect(prompt.indexOf("Health-data rule")).toBeGreaterThan(prompt.indexOf("Never invent"));
  });

  it("drops every field — the excerpt above all — when the document is medical", () => {
    const parsed = parseExtractedFields(
      JSON.stringify({
        isMedical: true,
        validUntil: "2027-03-01",
        issuedOn: "2026-03-01",
        issuer: "Cabinet medicina muncii",
        referenceNumber: "123",
        confidence: "high",
        rawExcerpt: "Apt cu restricții: hipertensiune",
      })
    );
    expect(parsed).toEqual({
      validUntil: null,
      issuedOn: null,
      issuer: null,
      referenceNumber: null,
      confidence: "low",
      rawExcerpt: null,
      isMedical: true,
    });
  });

  it("treats anything but a literal true as not medical", () => {
    const parsed = parseExtractedFields(JSON.stringify({ isMedical: "yes", validUntil: "2027-03-01", confidence: "high" }));
    expect(parsed.isMedical).toBeUndefined();
    expect(parsed.validUntil).toBe("2027-03-01");
  });
});
