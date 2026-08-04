import type { ObligationType, SubjectType } from "@prisma/client";

// --- Intake ---------------------------------------------------------------

export type IntakeQuestionType = "select" | "multiselect" | "number" | "boolean";

export interface IntakeQuestion {
  id: string;
  label: string; // i18n key
  type: IntakeQuestionType;
  options?: { value: string; label: string }[]; // for select/multiselect
  helpText?: string; // i18n key
  /** Only render this question if the given prior answer is truthy. */
  showIf?: { field: keyof IntakeAnswers; equals: unknown };
}

export interface IntakeAnswers {
  country: "RO" | "DE" | "AT" | "CH";
  industry: string;
  headcount: number;
  sites: number;
  has_lifting_equipment: boolean;
  lifting_types: string[];
  has_pressure_vessels: boolean;
  has_chemicals: boolean;
  has_work_at_height: boolean;
  has_electrical_installations: boolean;
}

// --- Trigger predicates -----------------------------------------------------
//
// Deliberately small: and/or/equals/gte-lte/includes cover every real case in
// the catalogue. No regex, no scripting, no eval — see lib/catalogue/evaluate.ts.

export type TriggerPredicate =
  | { always: true }
  | { field: keyof IntakeAnswers; equals: unknown }
  | { field: keyof IntakeAnswers; gte?: number; lte?: number }
  | { field: keyof IntakeAnswers; includes: string }
  | { and: TriggerPredicate[] }
  | { or: TriggerPredicate[] };

// --- Catalogue ---------------------------------------------------------------

export type CatalogueCountry = "RO" | "DE";

export interface CatalogueEntry {
  /** Stable id — never reuse, never change once shipped. Format: "RO-001" */
  id: string;
  /** Which country's law this belongs to */
  country: CatalogueCountry;
  /** Maps to ObligationType enum */
  type: ObligationType;
  /** Maps to SubjectType enum */
  subjectType: SubjectType;
  /** Default title for the generated obligation. May contain "{lifting_type}". */
  title: string;
  /** Default subjectLabel. May contain "{lifting_type}". */
  subjectLabel: string;
  /** The legal basis string shown in the register and on the landing page */
  legalBasis: string;
  /** ISO-8601 duration, or null for one-off */
  recurrence: string | null;
  /** Which intake answers make this entry applicable */
  triggers: TriggerPredicate;
  /** Suggested area (department) */
  suggestedArea?: string;
  /** Suggested owner role, not a specific person */
  suggestedOwnerRole?: string;
  /** Whether to generate one obligation per lifting_type, per site, etc. */
  expansion?: "per_lifting_type" | "per_site" | null;
}

export interface ProposedObligation {
  catalogueId: string; // traces back to the catalogue entry
  type: ObligationType;
  subjectType: SubjectType;
  title: string;
  subjectLabel: string;
  legalBasis: string;
  recurrence: string | null;
  suggestedArea?: string;
  suggestedOwnerRole?: string;
}
