"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { INTAKE_QUESTIONS } from "@/lib/catalogue/intake";
import type { IntakeAnswers, ProposedObligation } from "@/lib/catalogue/types";
import { recurrenceLabel } from "@/lib/domain/recurrence";
import { previewRegisterAction, confirmRegisterAction } from "./actions";
import { createTranslator, type Locale } from "@/lib/i18n";

const COUNTRY_Q = INTAKE_QUESTIONS.find((q) => q.id === "country")!;
const INDUSTRY_Q = INTAKE_QUESTIONS.find((q) => q.id === "industry")!;
const LIFTING_Q = INTAKE_QUESTIONS.find((q) => q.id === "lifting_types")!;

const DEFAULT_ANSWERS: IntakeAnswers = {
  country: "RO",
  industry: "manufacturing_general",
  headcount: 10,
  sites: 1,
  has_lifting_equipment: false,
  lifting_types: [],
  has_pressure_vessels: false,
  has_chemicals: false,
  has_work_at_height: false,
  has_electrical_installations: false,
};

interface SelectionRow extends ProposedObligation {
  checked: boolean;
  title: string;
  area: string;
  validUntil: string;
  editing: boolean;
}

export function SetupClient({
  isDemo,
  initialAnswers,
  existingCount,
  demoProposals,
  tenantCountry,
  locale,
}: {
  isDemo: boolean;
  initialAnswers: IntakeAnswers | null;
  existingCount: number;
  demoProposals: ProposedObligation[] | null;
  tenantCountry: string;
  locale: Locale;
}) {
  if (isDemo) {
    return <DemoReadOnlyView answers={initialAnswers} proposals={demoProposals ?? []} locale={locale} />;
  }
  return (
    <RegisterBuilder
      initialAnswers={initialAnswers}
      existingCount={existingCount}
      tenantCountry={tenantCountry}
      locale={locale}
    />
  );
}

function RegisterBuilder({
  initialAnswers,
  existingCount,
  tenantCountry,
  locale,
}: {
  initialAnswers: IntakeAnswers | null;
  existingCount: number;
  tenantCountry: string;
  locale: Locale;
}) {
  const t = createTranslator(locale);
  const router = useRouter();
  const [answers, setAnswers] = useState<IntakeAnswers>(
    initialAnswers ?? {
      ...DEFAULT_ANSWERS,
      country: (["RO", "DE", "AT", "CH"].includes(tenantCountry) ? tenantCountry : "RO") as IntakeAnswers["country"],
    }
  );
  const [step, setStep] = useState<"intake" | "review">("intake");
  const [selections, setSelections] = useState<SelectionRow[]>([]);
  const [alreadyPresentCount, setAlreadyPresentCount] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateAnswer<K extends keyof IntakeAnswers>(key: K, value: IntakeAnswers[K]) {
    setAnswers((a) => ({ ...a, [key]: value }));
  }

  async function handleBuild() {
    setPending(true);
    setError(null);
    const result = await previewRegisterAction(answers);
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    setAlreadyPresentCount(result.data.alreadyPresentCount);
    setSelections(
      result.data.proposals.map((p) => ({
        ...p,
        checked: true,
        title: p.title,
        area: p.suggestedArea ?? "",
        validUntil: p.defaultValidUntil ?? "",
        editing: false,
      }))
    );
    setStep("review");
  }

  function toggleChecked(idx: number) {
    setSelections((rows) => rows.map((r, i) => (i === idx ? { ...r, checked: !r.checked } : r)));
  }

  function toggleEdit(idx: number) {
    setSelections((rows) => rows.map((r, i) => (i === idx ? { ...r, editing: !r.editing } : r)));
  }

  function editField(idx: number, field: "title" | "area" | "validUntil", value: string) {
    setSelections((rows) => rows.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  }

  async function handleConfirm() {
    setError(null);
    const checkedRows = selections.filter((r) => r.checked);
    if (checkedRows.length === 0) {
      setError(t("setup.error.nothingSelected"));
      return;
    }
    if (checkedRows.some((r) => !r.validUntil)) {
      setError(t("setup.error.missingDate"));
      return;
    }

    setPending(true);
    const result = await confirmRegisterAction({
      answers,
      selections: selections.map((r) => ({
        catalogueId: r.catalogueId,
        subjectLabel: r.subjectLabel,
        checked: r.checked,
        title: r.title,
        area: r.area,
        validUntil: r.validUntil,
      })),
    });
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push(`/dashboard/register?added=${result.count}`);
  }

  const comingSoon = answers.country === "AT" || answers.country === "CH";

  return (
    <div>
      {step === "intake" && (
        <div className="detail-card">
          <h1>{t("setup.title")}</h1>
          <p className="sec-sub">
            {existingCount > 0 ? t("setup.reRunBody", { count: existingCount }) : t("setup.intro")}
          </p>

          {error && <p className="alert-error">{error}</p>}
          {comingSoon && <p className="alert-info">{t("setup.comingSoon")}</p>}

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="q-country">{t("intake.country.label")}</label>
              <select
                id="q-country"
                className="field-input"
                value={answers.country}
                onChange={(e) => updateAnswer("country", e.target.value as IntakeAnswers["country"])}
              >
                {COUNTRY_Q.options!.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t(`intake.country.${o.value}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="q-industry">{t("intake.industry.label")}</label>
              <select
                id="q-industry"
                className="field-input"
                value={answers.industry}
                onChange={(e) => updateAnswer("industry", e.target.value)}
              >
                {INDUSTRY_Q.options!.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t(`intake.industry.${o.value}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="q-headcount">{t("intake.headcount.label")}</label>
              <input
                id="q-headcount"
                type="number"
                min={1}
                max={9999}
                className="field-input"
                value={answers.headcount}
                onChange={(e) => updateAnswer("headcount", Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <div className="field-group">
              <label htmlFor="q-sites">{t("intake.sites.label")}</label>
              <input
                id="q-sites"
                type="number"
                min={1}
                max={99}
                className="field-input"
                value={answers.sites}
                onChange={(e) => updateAnswer("sites", Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
          </div>

          <BooleanField
            label={t("intake.has_electrical_installations.label")}
            value={answers.has_electrical_installations}
            onChange={(v) => updateAnswer("has_electrical_installations", v)}
            locale={locale}
          />

          <BooleanField
            label={t("intake.has_lifting_equipment.label")}
            value={answers.has_lifting_equipment}
            onChange={(v) => updateAnswer("has_lifting_equipment", v)}
            locale={locale}
          />
          {answers.has_lifting_equipment && (
            <div className="field-group">
              <label>{t("intake.lifting_types.label")}</label>
              <div className="lifting-types">
                {LIFTING_Q.options!.map((o) => {
                  const checked = answers.lifting_types.includes(o.value);
                  return (
                    <label key={o.value}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          updateAnswer(
                            "lifting_types",
                            checked
                              ? answers.lifting_types.filter((v) => v !== o.value)
                              : [...answers.lifting_types, o.value]
                          )
                        }
                      />
                      {t(`intake.lifting.${o.value}`)}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <BooleanField
            label={t("intake.has_pressure_vessels.label")}
            value={answers.has_pressure_vessels}
            onChange={(v) => updateAnswer("has_pressure_vessels", v)}
            locale={locale}
          />
          <BooleanField
            label={t("intake.has_chemicals.label")}
            value={answers.has_chemicals}
            onChange={(v) => updateAnswer("has_chemicals", v)}
            locale={locale}
          />
          <BooleanField
            label={t("intake.has_work_at_height.label")}
            value={answers.has_work_at_height}
            onChange={(v) => updateAnswer("has_work_at_height", v)}
            locale={locale}
          />

          <div className="form-actions">
            <button className="btn" onClick={handleBuild} disabled={pending || comingSoon}>
              {pending
                ? t("setup.submitting")
                : existingCount > 0
                ? t("setup.reRunSubmit")
                : t("setup.submit")}
            </button>
          </div>
        </div>
      )}

      {step === "review" && (
        <div>
          <div className="detail-card">
            <h2>{t("setup.reviewTitle")}</h2>
            <p className="sec-sub">{t("setup.reviewSummaryNew", { count: selections.length })}</p>
            {alreadyPresentCount > 0 && (
              <p className="sec-sub">{t("setup.reviewSummaryExisting", { count: alreadyPresentCount })}</p>
            )}
            <p className="detail-head sub" style={{ marginTop: 16 }}>
              {t("setup.legalBasisNote")}
            </p>
          </div>

          {error && <p className="alert-error">{error}</p>}

          {selections.length === 0 ? (
            <div className="detail-card">
              <p>{t("setup.reviewEmpty")}</p>
            </div>
          ) : (
            <div className="detail-card">
              {selections.map((row, idx) => (
                <div className="review-row" key={`${row.catalogueId}-${row.subjectLabel}`}>
                  <input type="checkbox" checked={row.checked} onChange={() => toggleChecked(idx)} />
                  <div>
                    <div className="gn">{row.title}</div>
                    <div className="ef">
                      {row.subjectLabel} · {recurrenceLabel(row.recurrence, t)}
                    </div>
                    {row.editing && (
                      <div className="review-edit">
                        <input
                          className="field-input"
                          value={row.title}
                          onChange={(e) => editField(idx, "title", e.target.value)}
                          placeholder={t("setup.fieldTitle")}
                        />
                        <input
                          className="field-input"
                          value={row.area}
                          onChange={(e) => editField(idx, "area", e.target.value)}
                          placeholder={t("setup.fieldArea")}
                        />
                        <input
                          className="field-input mono"
                          type="date"
                          value={row.validUntil}
                          onChange={(e) => editField(idx, "validUntil", e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                  <span className="legalpill">{row.legalBasis}</span>
                  <button type="button" className="btn btn-ghost" onClick={() => toggleEdit(idx)}>
                    {row.editing ? t("setup.editClose") : t("setup.editToggle")}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="form-actions">
            <button className="btn" onClick={handleConfirm} disabled={pending || selections.length === 0}>
              {pending ? t("setup.confirming") : t("setup.confirm")}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setStep("intake")} disabled={pending}>
              {t("form.cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function BooleanField({
  label,
  value,
  onChange,
  locale,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  locale: Locale;
}) {
  const t = createTranslator(locale);
  return (
    <div className="field-group">
      <label>{label}</label>
      <div className="boolean-choice">
        <label>
          <input type="radio" checked={value === true} onChange={() => onChange(true)} />
          {t("intake.boolean.yes")}
        </label>
        <label>
          <input type="radio" checked={value === false} onChange={() => onChange(false)} />
          {t("intake.boolean.no")}
        </label>
      </div>
    </div>
  );
}

function DemoReadOnlyView({
  answers,
  proposals,
  locale,
}: {
  answers: IntakeAnswers | null;
  proposals: ProposedObligation[];
  locale: Locale;
}) {
  const t = createTranslator(locale);
  return (
    <div>
      <div className="detail-card">
        <h1>{t("setup.demoTitle")}</h1>
        <p className="sec-sub">{t("setup.demoBody")}</p>
      </div>
      {answers && (
        <div className="detail-card">
          <dl className="detail-fields">
            <div>
              <dt>{t("intake.country.label")}</dt>
              <dd>{t(`intake.country.${answers.country}`)}</dd>
            </div>
            <div>
              <dt>{t("intake.industry.label")}</dt>
              <dd>{t(`intake.industry.${answers.industry}`)}</dd>
            </div>
            <div>
              <dt>{t("intake.headcount.label")}</dt>
              <dd>{answers.headcount}</dd>
            </div>
            <div>
              <dt>{t("intake.sites.label")}</dt>
              <dd>{answers.sites}</dd>
            </div>
          </dl>
        </div>
      )}
      <div className="detail-card">
        <div className="section-h">
          {t("setup.reviewTitle")} ({proposals.length})
        </div>
        {proposals.map((p) => (
          <div className="review-row" key={`${p.catalogueId}-${p.subjectLabel}`} style={{ gridTemplateColumns: "1fr auto" }}>
            <div>
              <div className="gn">{p.title}</div>
              <div className="ef">{p.subjectLabel}</div>
            </div>
            <span className="legalpill">{p.legalBasis}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
