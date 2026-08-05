import Anthropic from "@anthropic-ai/sdk";
import type { DocumentTemplate, DocumentType, DocumentCountry } from "./types";
import { nextCycle } from "@/lib/domain/recurrence";
import { formatDate } from "@/lib/domain/format";

const MODEL = "claude-haiku-4-5"; // structured document generation against a rigid template, not open-ended reasoning
const MAX_TOKENS = 2048; // a page or two of Markdown — keeps cost minimal, per the brief
const TIMEOUT_MS = 45_000; // longer than the OCR call: this is generation, not extraction

export interface GenerateRequest {
  template: DocumentTemplate;
  obligation: { title: string; legalBasis: string; type: string; area?: string };
  tenant: { name: string; siteName: string; country: string };
}

export interface GeneratedDocument {
  title: string;
  content: string; // Markdown
  documentType: DocumentType;
  reviewDate: string; // ISO date = now + reviewRecurrence
  legalBasis: string; // inherited from the obligation
  disclaimer: string; // the DRAFT banner text
}

function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set — document generation is unavailable.");
  }
  return new Anthropic({ apiKey });
}

/** "GED drafts. It does not certify." — shown as a banner and stamped into every generated document. */
export function draftBannerText(country: DocumentCountry): string {
  return country === "RO"
    ? "PROIECT — PENTRU VERIFICARE ȘI APROBARE"
    : "ENTWURF — ZUR ÜBERPRÜFUNG UND FREIGABE";
}

function signOffBlockText(country: DocumentCountry): string {
  return country === "RO"
    ? "Întocmit de: ___  Data: ___  Aprobat de: ___"
    : "Erstellt von: ___  Datum: ___  Freigegeben von: ___";
}

function measurementPlaceholder(country: DocumentCountry): string {
  return country === "RO" ? "[VALOARE MĂSURATĂ]" : "[MESSWERT EINTRAGEN]";
}

/**
 * Section headings per document type, verbatim from the brief's §4. Each
 * DocumentType only ever appears for one country in the template registry
 * EXCEPT risk_assessment_scaffold, which is registered for both RO and DE —
 * that's the only case sectionStructure() needs the country argument for.
 */
export function sectionStructure(type: DocumentType, country: DocumentCountry): string {
  switch (type) {
    case "instructiune_proprie_ssm":
      return [
        "1. Domeniu de aplicare",
        "2. Pericole identificate",
        "3. Măsuri de protecție",
        "4. EIP necesar",
        "5. Comportament în situații de urgență",
        "6. Prim ajutor",
      ].join("\n");
    case "betriebsanweisung":
      return [
        "1. Anwendungsbereich",
        "2. Gefahren",
        "3. Schutzmaßnahmen",
        "4. Erforderliche PSA",
        "5. Verhalten bei Störungen",
        "6. Erste Hilfe",
      ].join("\n");
    case "fisa_instruire":
      return [
        "1. Obiectivul instruirii",
        "2. Conținut principal (5–8 puncte cheie)",
        "3. Demonstrație practică",
        "4. Întrebări de verificare (3–5 întrebări)",
      ].join("\n");
    case "unterweisungsthema":
      return [
        "1. Unterweisungsziel",
        "2. Hauptinhalte (5–8 Stichpunkte)",
        "3. Praktische Unterweisung",
        "4. Verständnisfragen (3–5 Fragen)",
      ].join("\n");
    case "risk_assessment_scaffold":
      return country === "RO"
        ? [
            "1. Loc de muncă / activitate",
            "2. Tabel de identificare a pericolelor — doar antete, rândurile ca substituenți:",
            "   | Pericol | Sursă | Persoane afectate | Măsuri existente | Nivel de risc | Măsuri suplimentare |",
            "3. Evaluarea riscului rezidual — substituent",
            "4. Programul de revizuire",
          ].join("\n")
        : [
            "1. Arbeitsplatz / Tätigkeit",
            "2. Gefährdungstabelle — nur Kopfzeilen, Zeilen als Platzhalter:",
            "   | Gefahr | Quelle | Betroffene Personen | Bestehende Maßnahmen | Risikostufe | Zusätzliche Maßnahmen |",
            "3. Restrisikobewertung — Platzhalter",
            "4. Überprüfungsplan",
          ].join("\n");
  }
}

// Verbatim skeleton from the brief — do not improvise. Only the bracketed
// placeholders are substituted.
export function buildPrompt(request: GenerateRequest): string {
  const { template, obligation, tenant } = request;
  const isRo = template.country === "RO";
  const language = isRo ? "Romanian" : "German";

  return `You are generating a draft ${template.label} for a Romanian/German workplace.

Company: ${tenant.name}
Site: ${tenant.siteName}
Related obligation: ${obligation.title}
Legal basis: ${obligation.legalBasis}
Area: ${obligation.area ?? "—"}

Generate the document in ${language} as Markdown with these sections:
${sectionStructure(template.type, template.country)}

Rules:
- Write in the language of the country (${isRo ? "RO → Romanian" : "DE → German"}).
- Use formal register. In German, use Sie throughout.
- Reference the legal basis provided. Do NOT invent additional legal references.
- Do NOT generate specific risk scores, exposure limits, or measurements —
  leave placeholders like ${measurementPlaceholder(template.country)}.
- End with a sign-off block: "${signOffBlockText(template.country)}"
- This is a DRAFT. Include "${draftBannerText(template.country)}" at the top.`;
}

function documentTitleFor(request: GenerateRequest): string {
  return `${request.template.label} — ${request.obligation.title}`;
}

export async function generateDocument(request: GenerateRequest): Promise<GeneratedDocument> {
  const client = getClient();
  const prompt = buildPrompt(request);

  const message = await client.messages.create(
    {
      model: MODEL,
      max_tokens: MAX_TOKENS,
      messages: [{ role: "user", content: prompt }],
    },
    { timeout: TIMEOUT_MS }
  );

  const textBlock = message.content.find((b): b is Anthropic.TextBlock => b.type === "text");
  if (!textBlock) {
    throw new Error("No text response from the model.");
  }

  const reviewDate = formatDate(nextCycle(new Date(), request.template.reviewRecurrence));

  return {
    title: documentTitleFor(request),
    content: textBlock.text.trim(),
    documentType: request.template.type,
    reviewDate,
    legalBasis: request.obligation.legalBasis,
    disclaimer: draftBannerText(request.template.country),
  };
}
