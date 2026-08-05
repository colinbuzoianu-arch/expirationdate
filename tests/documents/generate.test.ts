import { describe, it, expect } from "vitest";
import { buildPrompt, sectionStructure, draftBannerText } from "@/lib/documents/generate";
import { DOCUMENT_TEMPLATES, findTemplate } from "@/lib/documents/templates";

function requestFor(type: string, country: "RO" | "DE") {
  const template = findTemplate(type, country);
  if (!template) throw new Error(`no template for ${type}/${country}`);
  return {
    template,
    obligation: { title: "Verificare stingătoare", legalBasis: "Legea 307/2006 art. 12", type: "FIRE_SAFETY", area: "Hall B" },
    tenant: { name: "Metalica Vest SRL", siteName: "Hala principală", country },
  };
}

describe("buildPrompt", () => {
  it("substitutes company, site, obligation, legal basis, and area", () => {
    const prompt = buildPrompt(requestFor("instructiune_proprie_ssm", "RO"));
    expect(prompt).toContain("Metalica Vest SRL");
    expect(prompt).toContain("Hala principală");
    expect(prompt).toContain("Verificare stingătoare");
    expect(prompt).toContain("Legea 307/2006 art. 12");
    expect(prompt).toContain("Hall B");
    expect(prompt).toContain("Instrucțiune proprie SSM");
  });

  it("directs Romanian generation for an RO template", () => {
    const prompt = buildPrompt(requestFor("instructiune_proprie_ssm", "RO"));
    expect(prompt).toContain("Generate the document in Romanian");
    expect(prompt).toContain("RO → Romanian");
  });

  it("directs German generation for a DE template, including the Sie rule", () => {
    const prompt = buildPrompt(requestFor("betriebsanweisung", "DE"));
    expect(prompt).toContain("Generate the document in German");
    expect(prompt).toContain("DE → German");
    expect(prompt).toContain("use Sie throughout");
  });

  it("never instructs the model to invent legal references", () => {
    const prompt = buildPrompt(requestFor("betriebsanweisung", "DE"));
    expect(prompt).toContain("Do NOT invent additional legal references");
  });

  it("instructs placeholders instead of fabricated measurements, localized per country", () => {
    const ro = buildPrompt(requestFor("instructiune_proprie_ssm", "RO"));
    expect(ro).toContain("[VALOARE MĂSURATĂ]");

    const de = buildPrompt(requestFor("betriebsanweisung", "DE"));
    expect(de).toContain("[MESSWERT EINTRAGEN]");
  });

  it("includes the localized sign-off block", () => {
    const ro = buildPrompt(requestFor("fisa_instruire", "RO"));
    expect(ro).toContain("Întocmit de: ___  Data: ___  Aprobat de: ___");

    const de = buildPrompt(requestFor("unterweisungsthema", "DE"));
    expect(de).toContain("Erstellt von: ___  Datum: ___  Freigegeben von: ___");
  });

  it("includes the DRAFT banner text, localized per country", () => {
    const ro = buildPrompt(requestFor("risk_assessment_scaffold", "RO"));
    expect(ro).toContain("PROIECT — PENTRU VERIFICARE ȘI APROBARE");

    const de = buildPrompt(requestFor("risk_assessment_scaffold", "DE"));
    expect(de).toContain("ENTWURF — ZUR ÜBERPRÜFUNG UND FREIGABE");
  });

  it("falls back to an em dash when the obligation has no area", () => {
    const req = requestFor("fisa_instruire", "RO");
    const prompt = buildPrompt({ ...req, obligation: { ...req.obligation, area: undefined } });
    expect(prompt).toContain("Area: —");
  });
});

describe("sectionStructure", () => {
  it("gives instructiune_proprie_ssm the 6-section own-instruction structure in Romanian", () => {
    const s = sectionStructure("instructiune_proprie_ssm", "RO");
    expect(s).toContain("Domeniu de aplicare");
    expect(s).toContain("Pericole identificate");
    expect(s).toContain("Măsuri de protecție");
    expect(s).toContain("EIP necesar");
    expect(s).toContain("Comportament în situații de urgență");
    expect(s).toContain("Prim ajutor");
  });

  it("gives betriebsanweisung the matching 6-section structure in German", () => {
    const s = sectionStructure("betriebsanweisung", "DE");
    expect(s).toContain("Anwendungsbereich");
    expect(s).toContain("Gefahren");
    expect(s).toContain("Schutzmaßnahmen");
    expect(s).toContain("Erforderliche PSA");
    expect(s).toContain("Verhalten bei Störungen");
    expect(s).toContain("Erste Hilfe");
  });

  it("gives fisa_instruire/unterweisungsthema the 4-section training structure", () => {
    const ro = sectionStructure("fisa_instruire", "RO");
    expect(ro).toContain("Obiectivul instruirii");
    expect(ro).toContain("Întrebări de verificare");

    const de = sectionStructure("unterweisungsthema", "DE");
    expect(de).toContain("Unterweisungsziel");
    expect(de).toContain("Verständnisfragen");
  });

  it("gives risk_assessment_scaffold the hazard-table structure, headers only, per country", () => {
    const ro = sectionStructure("risk_assessment_scaffold", "RO");
    expect(ro).toContain("Pericol | Sursă | Persoane afectate");
    expect(ro).toContain("Programul de revizuire");

    const de = sectionStructure("risk_assessment_scaffold", "DE");
    expect(de).toContain("Gefahr | Quelle | Betroffene Personen");
    expect(de).toContain("Überprüfungsplan");
  });
});

describe("draftBannerText", () => {
  it("returns the exact RO and DE disclaimer strings", () => {
    expect(draftBannerText("RO")).toBe("PROIECT — PENTRU VERIFICARE ȘI APROBARE");
    expect(draftBannerText("DE")).toBe("ENTWURF — ZUR ÜBERPRÜFUNG UND FREIGABE");
  });
});

describe("template registry", () => {
  it("has exactly the six rows from the brief's table", () => {
    expect(DOCUMENT_TEMPLATES).toHaveLength(6);
  });

  it("registers risk_assessment_scaffold for both countries with distinct labels", () => {
    const ro = findTemplate("risk_assessment_scaffold", "RO");
    const de = findTemplate("risk_assessment_scaffold", "DE");
    expect(ro?.label).toBe("Structura evaluării de riscuri");
    expect(de?.label).toBe("Gefährdungsbeurteilung — Gerüst");
    expect(ro?.label).not.toBe(de?.label);
  });

  it("registers every other type for exactly one country", () => {
    for (const type of ["instructiune_proprie_ssm", "fisa_instruire"] as const) {
      expect(findTemplate(type, "RO")).toBeDefined();
      expect(findTemplate(type, "DE")).toBeUndefined();
    }
    for (const type of ["betriebsanweisung", "unterweisungsthema"] as const) {
      expect(findTemplate(type, "DE")).toBeDefined();
      expect(findTemplate(type, "RO")).toBeUndefined();
    }
  });
});
