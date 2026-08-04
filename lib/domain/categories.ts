import type { ObligationType } from "@prisma/client";

// The dashboard filters by category; the schema stores the finer-grained
// ObligationType. One mapping, one place — nowhere else should switch on
// ObligationType to decide a category.
export const CATEGORY_TYPES = {
  Training: ["TRAINING"],
  Equipment: ["EQUIPMENT_INSPECTION", "ISCIR", "ELECTRICAL", "FIRE_SAFETY"],
  PPE: ["PPE"],
  Chemicals: ["SDS_REVIEW"],
  Permits: ["AUTHORIZATION", "WORK_AT_HEIGHT"],
  Other: ["ISO_AUDIT", "INSURANCE", "CUSTOM"],
} as const satisfies Record<string, readonly ObligationType[]>;

export type Category = keyof typeof CATEGORY_TYPES;

export const CATEGORIES = Object.keys(CATEGORY_TYPES) as Category[];

export function categoryForType(type: ObligationType): Category {
  for (const category of CATEGORIES) {
    if ((CATEGORY_TYPES[category] as readonly string[]).includes(type)) {
      return category;
    }
  }
  // Unreachable while CATEGORY_TYPES covers every ObligationType — the `satisfies`
  // above only checks the values are valid types, not that all types are covered,
  // so this stays as a loud failure if a new type is ever added to the schema
  // without updating the table.
  throw new Error(`No category mapped for obligation type: ${type}`);
}

export function typesForCategory(category: Category): readonly ObligationType[] {
  return CATEGORY_TYPES[category];
}
