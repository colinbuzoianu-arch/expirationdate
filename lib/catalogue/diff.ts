import type { ProposedObligation } from "./types";

export interface ExistingCatalogueObligation {
  catalogueId: string;
  subjectLabel: string;
}

export interface CatalogueDiff {
  /** Net-new proposals — nothing in the register matches this catalogueId + subjectLabel yet. */
  proposed: ProposedObligation[];
  /** Proposals that already have a corresponding row — never re-proposed, never deleted. */
  alreadyPresent: ProposedObligation[];
}

function key(catalogueId: string, subjectLabel: string): string {
  return `${catalogueId}::${subjectLabel}`;
}

/**
 * Re-running the intake must not duplicate what's already in the register.
 * Matched by (catalogueId, subjectLabel) — the composite handles expanded
 * entries correctly too, since each lifting type gets its own subjectLabel.
 * This is a diff, never an overwrite: existing obligations are never
 * deleted or modified here, even if the new answers no longer trigger them
 * — the user may have edited them, or may be tracking a real certificate
 * regardless of what the catalogue thinks should apply.
 */
export function diffAgainstExisting(
  proposals: ProposedObligation[],
  existing: ExistingCatalogueObligation[]
): CatalogueDiff {
  const existingKeys = new Set(existing.map((e) => key(e.catalogueId, e.subjectLabel)));

  const proposed: ProposedObligation[] = [];
  const alreadyPresent: ProposedObligation[] = [];

  for (const p of proposals) {
    if (existingKeys.has(key(p.catalogueId, p.subjectLabel))) {
      alreadyPresent.push(p);
    } else {
      proposed.push(p);
    }
  }

  return { proposed, alreadyPresent };
}
