export type DocumentType =
  | "instructiune_proprie_ssm" // RO: own safety instruction
  | "fisa_instruire" // RO: training topic sheet
  | "betriebsanweisung" // DE: operating instruction (GefStoffV/BetrSichV)
  | "unterweisungsthema" // DE: training topic
  | "risk_assessment_scaffold"; // both: Gefährdungsbeurteilung / evaluare riscuri skeleton

export type DocumentCountry = "RO" | "DE";

export interface DocumentTemplate {
  type: DocumentType;
  country: DocumentCountry;
  label: string; // display name
  description: string; // one-line explanation
  requiredContext: string[]; // fields the generator needs from the obligation
  reviewRecurrence: string; // ISO duration — the generated doc's own review cycle
}
