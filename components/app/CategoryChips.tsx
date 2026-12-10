// The register's category filter. Pill chips with the icon of the category's
// first obligation type and a live count, so "Chemicals 3" reads as a fact
// about this register rather than as a tab that might be empty.

import Link from "next/link";
import type { Category } from "@/lib/domain/categories";
import { AllCategoriesIcon, iconForCategory } from "./ObligationIcon";

export interface CategoryChip {
  /** null for the "all" chip. */
  category: Category | null;
  label: string;
  count: number;
  href: string;
  active: boolean;
}

export function CategoryChips({ chips, label }: { chips: CategoryChip[]; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {chips.map((chip) => {
        const Icon = chip.category ? iconForCategory(chip.category) : AllCategoriesIcon;
        return (
          <Link
            key={chip.category ?? "all"}
            href={chip.href}
            className={`chip-f${chip.active ? " on" : ""}`}
            aria-current={chip.active ? "true" : undefined}
          >
            <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
            {chip.label}
            <span className="c">{chip.count}</span>
          </Link>
        );
      })}
    </div>
  );
}
