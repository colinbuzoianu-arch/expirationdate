export interface ExtractedFields {
  validUntil: string | null; // ISO "YYYY-MM-DD"
  issuedOn: string | null;
  issuer: string | null;
  referenceNumber: string | null;
  confidence: "high" | "medium" | "low";
  rawExcerpt: string | null; // max 200 chars — the model's own note on where it found the date
  /**
   * True when the document is about a person's health (a fitness-for-work
   * certificate, a medical report). GED never keeps those: the caller
   * deletes the file. Every other field is null when this is true.
   */
  isMedical?: boolean;
}

export interface ObligationContext {
  type: string;
  title: string;
  country: string;
  legalBasis?: string;
}
