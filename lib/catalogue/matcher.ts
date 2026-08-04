import { evaluateTrigger } from "./evaluate";
import { LIFTING_LABELS_RO } from "./labels-ro";
import { LIFTING_LABELS_DE } from "./labels-de";
import type { CatalogueEntry, IntakeAnswers, ProposedObligation } from "./types";

function liftingLabel(liftingType: string, country: IntakeAnswers["country"]): string {
  const labels = country === "DE" ? LIFTING_LABELS_DE : LIFTING_LABELS_RO;
  return labels[liftingType] ?? liftingType;
}

function expand(template: string, liftingType: string, country: IntakeAnswers["country"]): string {
  return template.replace("{lifting_type}", liftingLabel(liftingType, country));
}

function toProposed(entry: CatalogueEntry, title: string, subjectLabel: string): ProposedObligation {
  return {
    catalogueId: entry.id,
    type: entry.type,
    subjectType: entry.subjectType,
    title,
    subjectLabel,
    legalBasis: entry.legalBasis,
    recurrence: entry.recurrence,
    suggestedArea: entry.suggestedArea,
    suggestedOwnerRole: entry.suggestedOwnerRole,
  };
}

/**
 * The model never generates a legal reference — it only selects rows from a
 * hand-maintained catalogue. Pure function: same answers + same catalogue
 * always produce the same proposals, in catalogue order.
 */
export function matchCatalogue(
  answers: IntakeAnswers,
  catalogue: CatalogueEntry[]
): ProposedObligation[] {
  const results: ProposedObligation[] = [];

  for (const entry of catalogue) {
    if (entry.country !== answers.country) continue;
    if (!evaluateTrigger(entry.triggers, answers)) continue;

    if (entry.expansion === "per_lifting_type") {
      for (const liftingType of answers.lifting_types) {
        results.push(
          toProposed(
            entry,
            expand(entry.title, liftingType, answers.country),
            expand(entry.subjectLabel, liftingType, answers.country)
          )
        );
      }
      continue;
    }

    results.push(toProposed(entry, entry.title, entry.subjectLabel));
  }

  return results;
}
