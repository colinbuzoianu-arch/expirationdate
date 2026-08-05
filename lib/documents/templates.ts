import type { DocumentTemplate, DocumentType, DocumentCountry } from "./types";

/**
 * risk_assessment_scaffold is the one type that appears for both countries
 * (with a different label per country) — every other type is country-specific,
 * matching the brief's table exactly. Registered as a flat list, not keyed by
 * country, since the lookups below need to filter and find by either axis.
 */
export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    type: "instructiune_proprie_ssm",
    country: "RO",
    label: "Instrucțiune proprie SSM",
    description: "Site-specific safety instruction for a hazard, task, or piece of equipment.",
    requiredContext: ["title", "legalBasis", "area"],
    reviewRecurrence: "P1Y",
  },
  {
    type: "fisa_instruire",
    country: "RO",
    label: "Tematică de instruire",
    description: "Training topic sheet for a scheduled safety briefing.",
    requiredContext: ["title", "legalBasis"],
    reviewRecurrence: "P6M",
  },
  {
    type: "betriebsanweisung",
    country: "DE",
    label: "Betriebsanweisung",
    description: "Operating instruction under GefStoffV/BetrSichV for a hazard, task, or piece of equipment.",
    requiredContext: ["title", "legalBasis", "area"],
    reviewRecurrence: "P1Y",
  },
  {
    type: "unterweisungsthema",
    country: "DE",
    label: "Unterweisungsthema",
    description: "Training topic sheet for a scheduled safety briefing.",
    requiredContext: ["title", "legalBasis"],
    reviewRecurrence: "P1Y",
  },
  {
    type: "risk_assessment_scaffold",
    country: "RO",
    label: "Structura evaluării de riscuri",
    description: "Skeleton for a workplace risk assessment — headers and placeholders, not a completed assessment.",
    requiredContext: ["title", "area"],
    reviewRecurrence: "P1Y",
  },
  {
    type: "risk_assessment_scaffold",
    country: "DE",
    label: "Gefährdungsbeurteilung — Gerüst",
    description: "Skeleton for a workplace risk assessment — headers and placeholders, not a completed assessment.",
    requiredContext: ["title", "area"],
    reviewRecurrence: "P1Y",
  },
];

export function getTemplatesForCountry(country: string): DocumentTemplate[] {
  return DOCUMENT_TEMPLATES.filter((t) => t.country === country);
}

export function findTemplate(type: string, country: string): DocumentTemplate | undefined {
  return DOCUMENT_TEMPLATES.find((t) => t.type === type && t.country === country);
}

export function isDocumentCountry(value: string): value is DocumentCountry {
  return value === "RO" || value === "DE";
}

export function isDocumentType(value: string): value is DocumentType {
  return DOCUMENT_TEMPLATES.some((t) => t.type === value);
}
