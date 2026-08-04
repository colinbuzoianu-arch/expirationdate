export interface ExtractedFields {
  validUntil: string | null; // ISO "YYYY-MM-DD"
  issuedOn: string | null;
  issuer: string | null;
  referenceNumber: string | null;
  confidence: "high" | "medium" | "low";
  rawExcerpt: string | null; // max 200 chars — the model's own note on where it found the date
}

export interface ObligationContext {
  type: string;
  title: string;
  country: string;
  legalBasis?: string;
}
