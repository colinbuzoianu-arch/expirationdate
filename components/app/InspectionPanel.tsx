// The "Inspector at the door" page body, shared by /dashboard/inspection and
// the sandbox: how ready the register is right now, what the pack contains,
// and the download control (a link in the app, a button in the sandbox).
// No hooks, so it renders on the server and in the client alike.

import type { ReactNode } from "react";
import { ClipboardCheck, FileSpreadsheet, FileText, FolderOpen } from "lucide-react";
import { createTranslator, type Locale } from "@/lib/i18n";
import { formatDataDate } from "@/lib/i18n/dates";
import type { Readiness } from "@/lib/export/inspection";

const LIST_MAX = 6;

export function InspectionPanel({
  locale,
  readiness,
  download,
  singleFiles,
}: {
  locale: Locale;
  readiness: Readiness;
  download: ReactNode;
  singleFiles?: ReactNode;
}) {
  const t = createTranslator(locale);
  const r = readiness;
  const allGreen = r.total > 0 && r.overdue === 0 && r.soon === 0 && r.withoutEvidence === 0;
  // One row per obligation: an overdue item with no evidence says both.
  const byKey = new Map<string, { key: string; text: string; notes: string[]; tone: "overdue" | "missing" }>();
  for (const o of r.overdueItems) {
    const key = `${o.title}\u0000${o.subjectLabel}`;
    byKey.set(key, {
      key,
      text: `${o.title} — ${o.subjectLabel}`,
      notes: [t("inspection.ready.overdueItem", { date: formatDataDate(o.validUntil, locale) })],
      tone: "overdue",
    });
  }
  for (const o of r.missingItems) {
    const key = `${o.title}\u0000${o.subjectLabel}`;
    const row = byKey.get(key);
    if (row) row.notes.push(t("inspection.ready.missingItem"));
    else byKey.set(key, { key, text: `${o.title} — ${o.subjectLabel}`, notes: [t("inspection.ready.missingItem")], tone: "missing" });
  }
  const toFix = [...byKey.values()];

  return (
    <div className="insp">
      <section className="card insp-hero">
        <div className="card-body">
          <div className="insp-download">{download}</div>
          <ul className="insp-contents" aria-label={t("inspection.contents.title")}>
            <li><ClipboardCheck size={16} aria-hidden="true" />{t("inspection.contents.readme")}</li>
            <li><FileSpreadsheet size={16} aria-hidden="true" />{t("inspection.contents.register")}</li>
            <li><FileText size={16} aria-hidden="true" />{t("inspection.contents.report")}</li>
            <li><FolderOpen size={16} aria-hidden="true" />{t("inspection.contents.evidence")}</li>
          </ul>
          {singleFiles && <p className="insp-single">{t("inspection.single")} {singleFiles}</p>}
        </div>
      </section>

      <section className="card">
        <div className="card-h">
          <h2>{t("inspection.ready.title")}</h2>
        </div>
        <div className="card-body">
          <dl className="insp-counts">
            <div className="ok"><dt>{t("inspection.ready.valid")}</dt><dd>{r.valid}</dd></div>
            <div className="soon"><dt>{t("inspection.ready.soon")}</dt><dd>{r.soon}</dd></div>
            <div className="overdue"><dt>{t("inspection.ready.overdue")}</dt><dd>{r.overdue}</dd></div>
            <div className="missing"><dt>{t("inspection.ready.missing")}</dt><dd>{r.withoutEvidence}</dd></div>
          </dl>
          {allGreen ? (
            <p className="insp-green">{t("inspection.ready.allGreen")}</p>
          ) : toFix.length > 0 ? (
            <>
              <h3 className="insp-fix-h">{t("inspection.ready.fixFirst")}</h3>
              <ul className="insp-fix">
                {toFix.slice(0, LIST_MAX).map((item) => (
                  <li key={item.key} className={item.tone}>
                    <span>{item.text}</span>
                    <span className="insp-note">{item.notes.join(" · ")}</span>
                  </li>
                ))}
              </ul>
              {toFix.length > LIST_MAX && (
                <p className="insp-more">{t("inspection.ready.more", { count: toFix.length - LIST_MAX })}</p>
              )}
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
