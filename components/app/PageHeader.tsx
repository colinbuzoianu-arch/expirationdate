// The top of "Today" and of the register: the mono date line, the title, a
// search box that always lands in the register, and whatever primary action
// the role is allowed. Presentational — the caller decides what the actions
// are and whether there are any.

import type { ReactNode } from "react";
import { Search } from "lucide-react";

export function PageHeader({
  dateLine,
  title,
  searchAction,
  searchPlaceholder,
  searchValue,
  actions,
}: {
  dateLine?: string;
  title: string;
  /** Where the search form submits — the register, in both apps. */
  searchAction?: string;
  searchPlaceholder: string;
  searchValue?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="pg-head">
      <div>
        {dateLine && <p className="pg-date">{dateLine}</p>}
        <h1>{title}</h1>
      </div>
      <div className="pg-head-right">
        {searchAction && (
          <form action={searchAction} method="get" className="pg-search" role="search">
            <Search className="ic" size={17} strokeWidth={1.8} aria-hidden="true" />
            <input
              type="search"
              name="q"
              defaultValue={searchValue ?? ""}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="field-input"
            />
          </form>
        )}
        {actions}
      </div>
    </header>
  );
}
