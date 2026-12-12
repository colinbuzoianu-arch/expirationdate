"use client";

// The free obligations check. One question per screen, a live count of the
// obligations the answers switch on, and the result grouped by type — all
// computed in the browser by the same engine the app's setup wizard uses
// (lib/catalogue: matchCatalogue over the hand-kept RO/DE catalogue).
// Nothing is sent anywhere; "Save as PDF" is the browser's print.

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { ObligationType } from "@prisma/client";
import { getCatalogue } from "@/lib/catalogue";
import { matchCatalogue } from "@/lib/catalogue/matcher";
import { INTAKE_QUESTIONS } from "@/lib/catalogue/intake";
import type { IntakeAnswers, ProposedObligation } from "@/lib/catalogue/types";
import { createTranslator } from "@/lib/i18n";
import { formatDataDate } from "@/lib/i18n/dates";
import { recurrenceLabel } from "@/lib/domain/recurrence";
import { CHECK_COPY, HEADCOUNT_BANDS, pluralOf } from "@/lib/landing/check-copy";
import { CONTACT_EMAIL, type LandingLocale } from "@/lib/landing/copy";

type Country = IntakeAnswers["country"];
type StepId = "country" | "industry" | "headcount" | "electrical" | "lifting" | "liftingTypes" | "pressure" | "chemicals" | "height";
type BoolField = "has_electrical_installations" | "has_lifting_equipment" | "has_pressure_vessels" | "has_chemicals" | "has_work_at_height";

interface Draft {
  country: Country | null;
  industry: string | null;
  headcount: number | null;
  has_electrical_installations: boolean | null;
  has_lifting_equipment: boolean | null;
  lifting_types: string[];
  has_pressure_vessels: boolean | null;
  has_chemicals: boolean | null;
  has_work_at_height: boolean | null;
}

const EMPTY: Draft = {
  country: null,
  industry: null,
  headcount: null,
  has_electrical_installations: null,
  has_lifting_equipment: null,
  lifting_types: [],
  has_pressure_vessels: null,
  has_chemicals: null,
  has_work_at_height: null,
};

const BOOL_STEPS: Record<string, BoolField> = {
  electrical: "has_electrical_installations",
  lifting: "has_lifting_equipment",
  pressure: "has_pressure_vessels",
  chemicals: "has_chemicals",
  height: "has_work_at_height",
};

const COUNTRIES = INTAKE_QUESTIONS.find((q) => q.id === "country")!.options!.map((o) => o.value as Country);
const INDUSTRIES = INTAKE_QUESTIONS.find((q) => q.id === "industry")!.options!.map((o) => o.value);
const LIFTING = INTAKE_QUESTIONS.find((q) => q.id === "lifting_types")!.options!.map((o) => o.value);
const TYPE_ORDER: ObligationType[] = ["TRAINING", "EQUIPMENT_INSPECTION", "ISCIR", "FIRE_SAFETY", "ELECTRICAL", "WORK_AT_HEIGHT", "SDS_REVIEW", "PPE", "AUTHORIZATION", "ISO_AUDIT", "INSURANCE", "CUSTOM"];

/** The questions to ask; "which lifting equipment?" only after a yes to lifting equipment. */
function stepsFor(d: Draft): StepId[] {
  return [
    "country",
    "industry",
    "headcount",
    "electrical",
    "lifting",
    ...(d.has_lifting_equipment ? (["liftingTypes"] as StepId[]) : []),
    "pressure",
    "chemicals",
    "height",
  ];
}

function covered(c: Country | null): c is "RO" | "DE" {
  return c === "RO" || c === "DE";
}

/** Unanswered questions count as "no" for the live tally. */
function toAnswers(d: Draft): IntakeAnswers {
  return {
    country: d.country ?? "RO",
    industry: d.industry ?? "other",
    headcount: d.headcount ?? 1,
    sites: 1,
    has_lifting_equipment: d.has_lifting_equipment === true,
    lifting_types: d.has_lifting_equipment ? d.lifting_types : [],
    has_pressure_vessels: d.has_pressure_vessels === true,
    has_chemicals: d.has_chemicals === true,
    has_work_at_height: d.has_work_at_height === true,
    has_electrical_installations: d.has_electrical_installations === true,
  };
}

export function matchFor(d: Draft): ProposedObligation[] {
  if (!covered(d.country)) return [];
  return matchCatalogue(toAnswers(d), getCatalogue(d.country));
}

function Check() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function ObligationsCheck({ locale, defaultCountry }: { locale: LandingLocale; defaultCountry: Country | null }) {
  const c = CHECK_COPY[locale].wizard;
  const r = CHECK_COPY[locale].results;
  const t = useMemo(() => createTranslator(locale), [locale]);
  const [draft, setDraft] = useState<Draft>({ ...EMPTY, country: defaultCountry });
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [email, setEmail] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const answersRef = useRef<HTMLDetailsElement>(null);

  const steps = stepsFor(draft);
  const current = steps[Math.min(step, steps.length - 1)];
  const results = useMemo(() => matchFor(draft), [draft]);
  const count = results.length;
  const isLast = step >= steps.length - 1;

  // Keep the tool in view as it changes height between questions.
  useEffect(() => {
    const el = top.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < 0 || rect.top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step, done]);

  function finish(d: Draft = draft) {
    setDone(true);
    (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: "obligations_check_completed", country: d.country, count: matchFor(d).length });
  }

  function advance(next: Draft) {
    setDraft(next);
    if (!covered(next.country)) return; // AT / CH: stays on the country step with the note
    if (step >= stepsFor(next).length - 1) finish(next);
    else setStep(step + 1);
  }

  function restart() {
    setDraft({ ...EMPTY, country: defaultCountry });
    setStep(0);
    setDone(false);
  }

  const countryName = draft.country ? t(`intake.country.${draft.country}`) : "";
  const headBand = HEADCOUNT_BANDS.find((b) => b.value === draft.headcount);
  const headLabel = headBand ? CHECK_COPY[locale].wizard.headcount.bands[headBand.key] : "";

  // ---------- results ----------
  if (done && covered(draft.country)) {
    const groups = TYPE_ORDER.map((type) => ({ type, items: results.filter((o) => o.type === type) })).filter((g) => g.items.length > 0);
    const mail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(r.mailSubject)}&body=${encodeURIComponent(
      r.mailBody
        .replace("{count}", String(count))
        .replace("{country}", countryName)
        .replace("{industry}", draft.industry ? t(`intake.industry.${draft.industry}`) : "")
        .replace("{headcount}", headLabel)
    )}`;
    const answered: [string, string][] = [
      [t("intake.country.label"), countryName],
      [t("intake.industry.label"), draft.industry ? t(`intake.industry.${draft.industry}`) : ""],
      [t("intake.headcount.label"), headLabel],
      ...Object.entries(BOOL_STEPS).map(([id, field]) => [CHECK_COPY[locale].wizard[id as "electrical"].q, draft[field] ? c.yes : c.no] as [string, string]),
      ...(draft.has_lifting_equipment && draft.lifting_types.length
        ? [[c.liftingTypes.q, draft.lifting_types.map((l) => t(`intake.lifting.${l}`)).join(", ")] as [string, string]]
        : []),
    ];
    return (
      <div className="ck-tool ck-results" ref={top}>
        <div className="ck-print-only">
          <div className="ck-print-brand">GED — Get Expiration Date</div>
          <h2>{r.printTitle.replace("{country}", countryName)}</h2>
          <p>{r.printGenerated.replace("{date}", formatDataDate(new Date(), locale))}</p>
        </div>
        <div className="ck-res-head">
          <span className="ck-res-count mono">{count}</span>
          <div>
            <h2>{pluralOf(locale, count, r.title)}</h2>
            <p>{r.sub.replace("{country}", countryName)}</p>
          </div>
        </div>
        <div className="ck-res-actions ck-no-print">
          <a href={mail} className="lp-btn lp-btn-lg">
            {r.build}
          </a>
          <button
            type="button"
            className="ck-btn-line"
            onClick={() => {
              // The answers belong on the PDF; a closed <details> wouldn't print.
              if (answersRef.current) answersRef.current.open = true;
              window.print();
            }}
          >
            {r.pdf}
          </button>
          <button type="button" className="ck-btn-text" onClick={() => setDone(false)}>
            {r.edit}
          </button>
        </div>
        <div className="ck-groups">
          {groups.map((g) => (
            <section key={g.type} className="ck-group">
              <h3>
                {t(`obligationType.${g.type}`)} <span className="mono">{g.items.length}</span>
              </h3>
              <ul>
                {g.items.map((o) => (
                  <li key={o.catalogueId + o.title}>
                    <div className="ck-item-main">
                      <span className="ck-item-title">{o.title}</span>
                      <span className="ck-item-sub">{o.subjectLabel}</span>
                    </div>
                    <dl className="ck-item-meta">
                      <div>
                        <dt>{r.legal}</dt>
                        <dd className="mono">{o.legalBasis}</dd>
                      </div>
                      <div>
                        <dt>{r.cycle}</dt>
                        <dd>{recurrenceLabel(o.recurrence, t)}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <details className="ck-answers" ref={answersRef}>
          <summary>{r.answers}</summary>
          <dl>
            {answered.map(([q, a]) => (
              <div key={q}>
                <dt>{q}</dt>
                <dd>{a}</dd>
              </div>
            ))}
          </dl>
        </details>
        <p className="ck-disclaimer">{r.disclaimer}</p>
        <button type="button" className="ck-btn-text ck-no-print" onClick={restart}>
          {r.restart}
        </button>
      </div>
    );
  }

  // ---------- questions ----------
  const progress = Math.round(((step + 1) / steps.length) * 100);
  const option = (selected: boolean, label: string, onClick: () => void, key: string) => (
    <button key={key} type="button" className={selected ? "ck-opt on" : "ck-opt"} aria-pressed={selected} onClick={onClick}>
      <span>{label}</span>
      {selected && <Check />}
    </button>
  );

  let body: ReactNode = null;
  if (current === "country") {
    body = (
      <>
        <h2 className="ck-q">{c.country.q}</h2>
        <p className="ck-help">{c.country.help}</p>
        <div className="ck-opts ck-opts-2">
          {COUNTRIES.map((v) => option(draft.country === v, t(`intake.country.${v}`), () => advance({ ...draft, country: v }), v))}
        </div>
        {draft.country && !covered(draft.country) && <NotCovered locale={locale} email={email} setEmail={setEmail} />}
      </>
    );
  } else if (current === "industry") {
    body = (
      <>
        <h2 className="ck-q">{c.industry.q}</h2>
        <div className="ck-opts ck-opts-2">
          {INDUSTRIES.map((v) => option(draft.industry === v, t(`intake.industry.${v}`), () => advance({ ...draft, industry: v }), v))}
        </div>
      </>
    );
  } else if (current === "headcount") {
    body = (
      <>
        <h2 className="ck-q">{c.headcount.q}</h2>
        <div className="ck-opts ck-opts-2">
          {HEADCOUNT_BANDS.map((b) => option(draft.headcount === b.value, c.headcount.bands[b.key], () => advance({ ...draft, headcount: b.value }), b.key))}
        </div>
      </>
    );
  } else if (current === "liftingTypes") {
    body = (
      <>
        <h2 className="ck-q">{c.liftingTypes.q}</h2>
        <p className="ck-help">{c.pickAll}</p>
        <div className="ck-opts ck-opts-2">
          {LIFTING.map((v) => {
            const on = draft.lifting_types.includes(v);
            return option(
              on,
              t(`intake.lifting.${v}`),
              () => setDraft({ ...draft, lifting_types: on ? draft.lifting_types.filter((x) => x !== v) : [...draft.lifting_types, v] }),
              v
            );
          })}
        </div>
      </>
    );
  } else {
    const field = BOOL_STEPS[current];
    const q = c[current as "electrical"];
    body = (
      <>
        <h2 className="ck-q">{q.q}</h2>
        <p className="ck-help">{q.help}</p>
        <div className="ck-opts ck-opts-2 ck-opts-yn">
          {option(draft[field] === true, c.yes, () => advance({ ...draft, [field]: true }), "yes")}
          {option(draft[field] === false, c.no, () => advance({ ...draft, [field]: false }), "no")}
        </div>
      </>
    );
  }

  const canNext =
    current === "liftingTypes" ? draft.lifting_types.length > 0 : current === "country" ? covered(draft.country) : current === "industry" ? draft.industry !== null : current === "headcount" ? draft.headcount !== null : draft[BOOL_STEPS[current]] !== null;

  return (
    <div className="ck-tool" ref={top}>
      <div className="ck-top mono">
        <span>{c.progress.replace("{n}", String(step + 1)).replace("{total}", String(steps.length))}</span>
        <span aria-live="polite">
          {covered(draft.country) && (
            <>
              {c.soFar} <strong>{pluralOf(locale, count, c.count)}</strong>
            </>
          )}
        </span>
      </div>
      <div className="ck-bar" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>
      <div className="ck-body" key={current}>
        {body}
      </div>
      <div className="ck-nav">
        <button type="button" className="ck-btn-text" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
          ← {c.back}
        </button>
        <button
          type="button"
          className="ck-next"
          disabled={!canNext}
          onClick={() => (isLast ? finish() : setStep(step + 1))}
        >
          {isLast ? c.finish : c.next}
        </button>
      </div>
    </div>
  );
}

function NotCovered({ locale, email, setEmail }: { locale: LandingLocale; email: string; setEmail: (v: string) => void }) {
  const c = CHECK_COPY[locale].wizard;
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("GED — AT/CH")}&body=${encodeURIComponent(email)}`;
  }
  return (
    <form className="ck-notcovered" onSubmit={onSubmit}>
      <p>{c.notCovered}</p>
      <div>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" autoComplete="email" />
        <button type="submit" className="lp-btn lp-btn-sm">
          {c.notCoveredCta}
        </button>
      </div>
    </form>
  );
}
