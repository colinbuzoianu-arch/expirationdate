import { OBLIGATIONS_RO } from "./obligations-ro";
import { OBLIGATIONS_DE } from "./obligations-de";
import type { CatalogueEntry } from "./types";

/**
 * AT/CH intentionally return an empty catalogue rather than reusing German
 * or Romanian entries — different enforcement bodies, forms, and cycles.
 * Faking it with relabeled DE rows is worse than an honest "coming soon."
 * The map (not a switch) is the seam: adding catalogueAT/catalogueCH later
 * is a two-line change here, nowhere else.
 */
const cataloguesByCountry: Record<string, CatalogueEntry[]> = {
  RO: OBLIGATIONS_RO,
  DE: OBLIGATIONS_DE,
  // AT: catalogueAT, — future
  // CH: catalogueCH, — future
};

export function getCatalogue(country: string): CatalogueEntry[] {
  return cataloguesByCountry[country] ?? [];
}

/** For tracing an Obligation.catalogueId back to its legalBasis etc. (e.g. for the OCR prompt). */
export function findCatalogueEntry(catalogueId: string): CatalogueEntry | undefined {
  return Object.values(cataloguesByCountry)
    .flat()
    .find((entry) => entry.id === catalogueId);
}
