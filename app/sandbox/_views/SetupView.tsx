"use client";

// Mirror of app/dashboard/setup/SetupClient.tsx — the register builder, fully
// live. The real demo tenant only gets a read-only view of someone else's
// answers; the sandbox lets a visitor answer the ten questions themselves and
// watch the register assemble, which is the whole pitch.
//
// The proposals come from the product's own catalogue and matcher
// (lib/catalogue/*) for whichever country the visitor picks, so every legal
// reference on this screen is the same hand-maintained string the real app
// would show. Nothing here invents one.

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getCatalogue } from "@/lib/catalogue";
import { matchCatalogue } from "@/lib/catalogue/matcher";
import { diffAgainstExisting } from "@/lib/catalogue/diff";
import { LIFTING_LABELS_DE } from "@/lib/catalogue/labels-de";
import { LIFTING_LABELS_RO } from "@/lib/catalogue/labels-ro";
import { INTAKE_QUESTIONS } from "@/lib/catalogue/intake";
import type { IntakeAnswers } from "@/lib/catalogue/types";
import { recurrenceLabel } from "@/lib/domain/recurrence";
import type { Locale } from "@/lib/i18n";
import { useSandbox, can } from "@/lib/sandbox/store";

// The {lifting_type} placeholder labels the catalogue expands with. EN has no
// table of its own: lib/catalogue/intake.ts already carries English labels.
const LIFTING_LABELS: Record<Locale, Record<string, string>> = {
  ro: LIFTING_LABELS_RO,
  de: LIFTING_LABELS_DE,
  en: {},
};

type Step = "intake" | "review";

interface ReviewRow {
  catalogueId: string;
  title: string;
  subjectLabel: string;
  legalBasis: string;
  recurrence: string | null;
  type: IntakeProposalType;
  subjectType: IntakeProposalSubjectType;
  area: string;
  validUntil: string;
  checked: boolean;
  editing: boolean;
}

// The matcher returns the Prisma enum names as plain strings; the sandbox
// store takes the same names, so these aliases just avoid importing
// @prisma/client here only for two type positions.
type IntakeProposalType = Parameters<ReturnType<typeof useSandbox>["createObligation"]>[0]["type"];
type IntakeProposalSubjectType = Parameters<
  ReturnType<typeof useSandbox>["createObligation"]
>[0]["subjectType"];

/** The intake, pre-answered to describe the sandbox's own fictional company —
 *  so the first run proposes a register that fits what's already on screen.
 *  The country follows the tenant, never a hardcoded "RO". */
function defaultAnswers(country: IntakeAnswers["country"], headcount: number): IntakeAnswers {
  return {
    country,
    industry: "manufacturing_metal",
    headcount,
    sites: 2,
    has_lifting_equipment: true,
    lifting_types: ["overhead_crane", "forklift"],
    has_pressure_vessels: true,
    has_chemicals: true,
    has_work_at_height: true,
    has_electrical_installations: true,
  };
}

function optionsFor(id: string): { value: string; label: string }[] {
  return INTAKE_QUESTIONS.find((q) => q.id === id)?.options ?? [];
}

function BooleanField({
  label,
  value,
  onChange,
  t,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  t: (key: string) => string;
}) {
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

export function SetupView() {
  const router = useRouter();
  const sb = useSandbox();
  const { locale, t, s, base } = sb;
  const liftingLabels = LIFTING_LABELS[locale];

  const [step, setStep] = useState<Step>("intake");
  const [answers, setAnswers] = useState<IntakeAnswers>(
    (sb.state.intakeAnswers as IntakeAnswers | null) ??
      defaultAnswers(sb.state.tenant.country, sb.state.obligations.length > 0 ? 43 : 20)
  );
  const [selections, setSelections] = useState<ReviewRow[]>([]);
  const [alreadyPresentCount, setAlreadyPresentCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const existingCount = useMemo(
    () => sb.state.obligations.filter((o) => o.catalogueId).length,
    [sb.state.obligations]
  );

  if (!can(sb.state.role, "obligation.create")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{t("setup.forbidden")}</p>
        <Link href={base} className="btn btn-ghost">
          {t("setup.backToDashboard")}
        </Link>
      </div>
    );
  }

  function updateAnswer<K extends keyof IntakeAnswers>(key: K, value: IntakeAnswers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  }

  function handleBuild() {
    setError(null);

    const proposals = matchCatalogue(answers, getCatalogue(answers.country));
    const { proposed, alreadyPresent } = diffAgainstExisting(
      proposals,
      sb.state.obligations
        .filter((o) => o.catalogueId)
        .map((o) => ({ catalogueId: o.catalogueId as string, subjectLabel: o.subjectLabel }))
    );

    setAlreadyPresentCount(alreadyPresent.length);
    setSelections(
      proposed.map((p) => ({
        catalogueId: p.catalogueId,
        title: p.title,
        subjectLabel: p.subjectLabel,
        legalBasis: p.legalBasis,
        recurrence: p.recurrence,
        type: p.type as IntakeProposalType,
        subjectType: p.subjectType as IntakeProposalSubjectType,
        area: p.suggestedArea ?? "",
        validUntil: "",
        checked: true,
        editing: false,
      }))
    );
    setStep("review");
  }

  function toggleChecked(idx: number) {
    setSelections((prev) => prev.map((r, i) => (i === idx ? { ...r, checked: !r.checked } : r)));
  }

  function toggleEdit(idx: number) {
    setSelections((prev) => prev.map((r, i) => (i === idx ? { ...r, editing: !r.editing } : r)));
  }

  function editField(idx: number, field: "title" | "area" | "validUntil", value: string) {
    setSelections((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  }

  /** Fills every blank date from each row's own recurrence, counted from
   *  today — the sandbox equivalent of "I'll sort the real dates later". */
  function prefillDates() {
    const today = new Date().toISOString().slice(0, 10);
    setSelections((prev) =>
      prev.map((r) => {
        if (r.validUntil) return r;
        const d = new Date(`${today}T00:00:00Z`);
        const m = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?$/.exec(r.recurrence ?? "P1Y");
        if (m?.[1]) d.setUTCFullYear(d.getUTCFullYear() + Number(m[1]));
        if (m?.[2]) d.setUTCMonth(d.getUTCMonth() + Number(m[2]));
        if (m?.[3]) d.setUTCDate(d.getUTCDate() + Number(m[3]));
        if (!m) d.setUTCFullYear(d.getUTCFullYear() + 1);
        return { ...r, validUntil: d.toISOString().slice(0, 10) };
      })
    );
  }

  function handleConfirm() {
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

    const count = sb.confirmSetup(
      checkedRows.map((r) => ({
        type: r.type,
        subjectType: r.subjectType,
        title: r.title,
        subjectLabel: r.subjectLabel,
        area: r.area || null,
        siteId: sb.state.sites[0]?.id ?? null,
        ownerId: null,
        validFrom: null,
        validUntil: r.validUntil,
        recurrence: r.recurrence,
        legalBasis: r.legalBasis,
        catalogueId: r.catalogueId,
      })),
      answers as unknown as Record<string, unknown>
    );

    router.push(`${base}?added=${count}`);
  }

  const comingSoon = answers.country === "AT" || answers.country === "CH";

  return (
    <div>
      <Link href={base} className="dash-back">
        {t("setup.backToDashboard")}
      </Link>

      {step === "intake" && (
        <div className="detail-card" style={{ marginTop: 16 }}>
          <h1 style={{ fontFamily: "Archivo", fontSize: 23, fontWeight: 800 }}>{t("setup.title")}</h1>
          <p className="sec-sub">
            {existingCount > 0 ? t("setup.reRunBody", { count: existingCount }) : t("setup.intro")}
          </p>

          {error && <p className="alert-error">{error}</p>}
          {comingSoon && <p className="alert-info">{t("setup.comingSoon")}</p>}

          <div className="field-row" style={{ marginTop: 18 }}>
            <div className="field-group">
              <label htmlFor="q-country">{t("intake.country.label")}</label>
              <select
                id="q-country"
                className="field-input"
                value={answers.country}
                onChange={(e) => updateAnswer("country", e.target.value as IntakeAnswers["country"])}
              >
                {optionsFor("country").map((o) => (
                  <option key={o.value} value={o.value}>
                    {s.countryLabels[o.value] ?? o.label}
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
                {optionsFor("industry").map((o) => (
                  <option key={o.value} value={o.value}>
                    {s.industryLabels[o.value] ?? o.label}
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
              <p className="renew-hint">{t("intake.headcount.help")}</p>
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
              <p className="renew-hint">{t("intake.sites.help")}</p>
            </div>
          </div>

          <BooleanField
            label={t("intake.has_electrical_installations.label")}
            value={answers.has_electrical_installations}
            t={t}
            onChange={(v) => updateAnswer("has_electrical_installations", v)}
          />

          <BooleanField
            label={t("intake.has_lifting_equipment.label")}
            value={answers.has_lifting_equipment}
            t={t}
            onChange={(v) => updateAnswer("has_lifting_equipment", v)}
          />
          {answers.has_lifting_equipment && (
            <div className="field-group">
              <label>{t("intake.lifting_types.label")}</label>
              <div className="lifting-types">
                {optionsFor("lifting_types").map((o) => {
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
                      {liftingLabels[o.value] ?? o.label}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <BooleanField
            label={t("intake.has_pressure_vessels.label")}
            value={answers.has_pressure_vessels}
            t={t}
            onChange={(v) => updateAnswer("has_pressure_vessels", v)}
          />
          <BooleanField
            label={t("intake.has_chemicals.label")}
            value={answers.has_chemicals}
            t={t}
            onChange={(v) => updateAnswer("has_chemicals", v)}
          />
          <BooleanField
            label={t("intake.has_work_at_height.label")}
            value={answers.has_work_at_height}
            t={t}
            onChange={(v) => updateAnswer("has_work_at_height", v)}
          />

          <div className="form-actions">
            <button type="button" className="btn" onClick={handleBuild} disabled={comingSoon}>
              {existingCount > 0 ? t("setup.reRunSubmit") : t("setup.submit")}
            </button>
          </div>
        </div>
      )}

      {step === "review" && (
        <div>
          <div className="detail-card" style={{ marginTop: 16 }}>
            <h2 style={{ fontSize: 22 }}>{t("setup.reviewTitle")}</h2>
            <p className="sec-sub">{t("setup.reviewSummaryNew", { count: selections.length })}</p>
            {alreadyPresentCount > 0 && (
              <p className="sec-sub">{t("setup.reviewSummaryExisting", { count: alreadyPresentCount })}</p>
            )}
            <p className="renew-hint" style={{ marginTop: 16 }}>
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
                      {row.validUntil ? ` · ${row.validUntil}` : ""}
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
                          aria-label={t("setup.fieldValidUntil")}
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
            <button type="button" className="btn" onClick={handleConfirm} disabled={selections.length === 0}>
              {t("setup.confirm")}
            </button>
            <button type="button" className="btn btn-ghost" onClick={prefillDates}>
              {s.setupPrefillDates}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setStep("intake")}>
              {t("form.cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
