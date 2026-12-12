import Anthropic from "@anthropic-ai/sdk";
import type { ExtractedFields, ObligationContext } from "./types";

const MODEL = "claude-haiku-4-5"; // date extraction from a structured document, not reasoning — keeps this under $0.01/call
const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB, checked before base64 encoding (which inflates size ~33%)
const TIMEOUT_MS = 30_000;

type ImageMediaType = "image/jpeg" | "image/png" | "image/webp";
const IMAGE_MEDIA_TYPES: readonly string[] = ["image/jpeg", "image/png", "image/webp"];

export class FileTooLargeError extends Error {
  constructor(message = "This file is too large to read (max 20 MB).") {
    super(message);
  }
}

export class UnsupportedMediaTypeError extends Error {
  constructor(mediaType: string) {
    super(`Unsupported file type for certificate reading: ${mediaType}`);
  }
}

function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set — certificate reading is unavailable.");
  }
  return new Anthropic({ apiKey });
}

/**
 * Added after the brief, as its own block so the brief's wording above stays
 * verbatim: GED must never hold health data (see CLAUDE.md), and a
 * photographed fișă de aptitudine looks a lot like a certificate. The model
 * flags it and quotes nothing from it; the caller deletes the file.
 */
export const MEDICAL_RULE = `

Health-data rule (overrides everything above):
- Also return "isMedical": true if the document is a medical document about a person's health —
  a fitness-for-work certificate ("fișă de aptitudine", "aviz medical", "Eignungsuntersuchung",
  "arbeitsmedizinische Vorsorge", "medical certificate"), a medical report, diagnosis or test result.
  Otherwise return "isMedical": false.
- If "isMedical" is true, return null for every other field, including "rawExcerpt".
  Do not quote or describe any health information.`;

// Verbatim from the brief — do not rephrase. Only the three {placeholders} are substituted.
export function buildPrompt(context: ObligationContext): string {
  return buildBriefPrompt(context) + MEDICAL_RULE;
}

function buildBriefPrompt(context: ObligationContext): string {
  const legalBasis = context.legalBasis && context.legalBasis.trim() ? context.legalBasis : "unspecified";
  return `You are reading a safety/health compliance certificate or inspection report.
The document is from ${context.country} and relates to: ${context.title} (${legalBasis}).

Extract the following fields from the document. Return ONLY valid JSON, no preamble.

{
  "validUntil": "YYYY-MM-DD or null if not found",
  "issuedOn": "YYYY-MM-DD or null if not found",
  "issuer": "issuing authority or organization, or null",
  "referenceNumber": "document reference/protocol number, or null",
  "confidence": "high if dates are clearly printed, medium if handwritten or partially legible, low if guessing",
  "rawExcerpt": "brief quote or description of where you found the date, max 200 chars"
}

Rules:
- If a field is not visible in the document, return null for it. Never invent.
- For "validUntil": look for "valabil până la", "gültig bis", "valid until",
  "nächste Prüfung", "next inspection", "Prüffrist", "termen de verificare",
  "data următoarei verificări", "scadenţa următoarei verificări se fixează la
  data de" (the real ISCIR proces-verbal wording — the deadline follows
  "data de"). If only an issue date and a validity period are given (e.g.
  "issued 2024-08-15, valid 2 years"), compute the end date.
- Dates may be in DD.MM.YYYY, DD/MM/YYYY, YYYY-MM-DD, or written out.
  Always return ISO 8601 (YYYY-MM-DD).
- "confidence" reflects legibility, not your certainty about the obligation type.`;
}

function isValidIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/**
 * Parses the model's JSON response. Fails closed on anything unexpected:
 * an unrecognised or missing confidence becomes "low" (never silently
 * upgraded to something more trustworthy-sounding), and a field that isn't
 * the type/shape we asked for becomes null rather than passed through raw.
 */
export function parseExtractedFields(raw: string): ExtractedFields {
  const jsonText = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("Could not parse the model's response as JSON.");
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Model response was not a JSON object.");
  }

  const obj = parsed as Record<string, unknown>;

  const confidence: ExtractedFields["confidence"] =
    obj.confidence === "high" || obj.confidence === "medium" || obj.confidence === "low"
      ? obj.confidence
      : "low";

  // A medical document yields nothing but the flag — not even an excerpt,
  // whatever the model returned alongside it.
  if (obj.isMedical === true) {
    return {
      validUntil: null,
      issuedOn: null,
      issuer: null,
      referenceNumber: null,
      confidence: "low",
      rawExcerpt: null,
      isMedical: true,
    };
  }

  return {
    validUntil: isValidIsoDate(obj.validUntil) ? obj.validUntil : null,
    issuedOn: isValidIsoDate(obj.issuedOn) ? obj.issuedOn : null,
    issuer: typeof obj.issuer === "string" && obj.issuer.trim() ? obj.issuer.trim() : null,
    referenceNumber:
      typeof obj.referenceNumber === "string" && obj.referenceNumber.trim()
        ? obj.referenceNumber.trim()
        : null,
    confidence,
    rawExcerpt: typeof obj.rawExcerpt === "string" ? obj.rawExcerpt.slice(0, 200) : null,
  };
}

/**
 * Fetches the file server-side from a signed URL and base64-encodes it —
 * the signed URL itself is never sent to the Anthropic API as a source,
 * since it can expire before the API gets to fetching it.
 */
export async function extractCertificateFields(
  fileUrl: string,
  mediaType: string,
  obligationContext: ObligationContext
): Promise<ExtractedFields> {
  const isPdf = mediaType === "application/pdf";
  if (!isPdf && !IMAGE_MEDIA_TYPES.includes(mediaType)) {
    throw new UnsupportedMediaTypeError(mediaType);
  }

  const fileResponse = await fetch(fileUrl);
  if (!fileResponse.ok) {
    throw new Error(`Failed to fetch the evidence file (${fileResponse.status}).`);
  }

  const arrayBuffer = await fileResponse.arrayBuffer();
  if (arrayBuffer.byteLength > MAX_FILE_BYTES) {
    throw new FileTooLargeError();
  }

  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const client = getClient();

  const documentOrImageBlock: Anthropic.ContentBlockParam = isPdf
    ? {
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: base64 },
      }
    : {
        type: "image",
        source: { type: "base64", media_type: mediaType as ImageMediaType, data: base64 },
      };

  const message = await client.messages.create(
    {
      model: MODEL,
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [documentOrImageBlock, { type: "text", text: buildPrompt(obligationContext) }],
        },
      ],
    },
    { timeout: TIMEOUT_MS }
  );

  const textBlock = message.content.find((b): b is Anthropic.TextBlock => b.type === "text");
  if (!textBlock) {
    throw new Error("No text response from the model.");
  }

  return parseExtractedFields(textBlock.text);
}
