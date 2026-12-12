// Choosing which tags go on the sheet: a GET form of checkboxes, so the
// selection is in the URL and a sheet can be bookmarked or reprinted.
// Shared by /dashboard/tags and the sandbox (which passes its own action).

import { createTranslator, type Locale } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";

export interface TagOption {
  id: string;
  title: string;
  subjectLabel: string;
}

export function TagPicker({
  locale,
  options,
  selected,
  action,
}: {
  locale: Locale;
  options: TagOption[];
  selected: Set<string>;
  action: string;
}) {
  const t = createTranslator(locale);
  return (
    <details className="card tag-picker">
      <summary className="card-h">
        <h2>{t("tags.choose")}</h2>
        <span className="meta">{plural(t, locale, "tags.count", selected.size)}</span>
      </summary>
      <form method="get" action={action} className="card-body">
        <ul className="tag-options">
          {options.map((o) => (
            <li key={o.id}>
              <label>
                <input type="checkbox" name="id" value={o.id} defaultChecked={selected.has(o.id)} />
                <span>{o.title}</span>
                <span className="tag-opt-sub">{o.subjectLabel}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="tag-picker-actions">
          <button type="submit" className="btn btn-sm">{t("tags.show")}</button>
          <a href={action} className="btn btn-sm btn-ghost">{t("tags.all")}</a>
        </div>
      </form>
    </details>
  );
}
