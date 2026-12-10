"use client";

// Mirror of app/dashboard/ObligationForm.tsx — same fields, same order, same
// labels. Controlled rather than a Server Action form, since there's no
// server to post to; the type/subject-type option lists come from the
// sandbox's own enums (lib/sandbox/seed.ts) so this file never pulls
// @prisma/client into the browser bundle.

import { useState } from "react";
import Link from "next/link";
import { RECURRENCE_OPTIONS } from "@/lib/domain/recurrence";
import { OBLIGATION_TYPES, SUBJECT_TYPES } from "@/lib/sandbox/seed";
import { useSandbox, type ObligationInput } from "@/lib/sandbox/store";

export interface FormDefaults {
  type?: ObligationInput["type"];
  subjectType?: ObligationInput["subjectType"];
  title?: string;
  subjectLabel?: string;
  area?: string;
  siteId?: string;
  validFrom?: string;
  validUntil?: string;
  recurrence?: string;
  ownerId?: string;
  legalBasis?: string;
}

export function ObligationForm({
  defaults = {},
  submitLabel,
  cancelHref,
  onSubmit,
}: {
  defaults?: FormDefaults;
  submitLabel: string;
  cancelHref: string;
  onSubmit: (input: ObligationInput) => void;
}) {
  const { state, t } = useSandbox();

  const [type, setType] = useState<ObligationInput["type"]>(defaults.type ?? "TRAINING");
  const [subjectType, setSubjectType] = useState<ObligationInput["subjectType"]>(
    defaults.subjectType ?? "PERSON"
  );
  const [title, setTitle] = useState(defaults.title ?? "");
  const [subjectLabel, setSubjectLabel] = useState(defaults.subjectLabel ?? "");
  const [area, setArea] = useState(defaults.area ?? "");
  const [siteId, setSiteId] = useState(defaults.siteId ?? "");
  const [validFrom, setValidFrom] = useState(defaults.validFrom ?? "");
  const [validUntil, setValidUntil] = useState(defaults.validUntil ?? "");
  const [recurrence, setRecurrence] = useState(defaults.recurrence ?? "");
  const [ownerId, setOwnerId] = useState(defaults.ownerId ?? "");
  const [legalBasis, setLegalBasis] = useState(defaults.legalBasis ?? "");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !subjectLabel.trim() || !validUntil) {
      setError(t("error.validation"));
      return;
    }
    setError(null);
    onSubmit({
      type,
      subjectType,
      title: title.trim(),
      subjectLabel: subjectLabel.trim(),
      area: area.trim() || null,
      siteId: siteId || null,
      ownerId: ownerId || null,
      validFrom: validFrom || null,
      validUntil,
      recurrence: recurrence || null,
      legalBasis: legalBasis.trim() || null,
    });
  }

  return (
    <form onSubmit={submit} className="detail-card">
      {error && <p className="alert-error">{error}</p>}

      <div className="field-row">
        <div className="field-group">
          <label htmlFor="type">{t("form.labelType")}</label>
          <select
            id="type"
            value={type}
            onChange={(e) => setType(e.target.value as ObligationInput["type"])}
            className="field-input"
          >
            {OBLIGATION_TYPES.map((v) => (
              <option key={v} value={v}>
                {t(`obligationType.${v}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="field-group">
          <label htmlFor="subjectType">{t("form.labelSubjectType")}</label>
          <select
            id="subjectType"
            value={subjectType}
            onChange={(e) => setSubjectType(e.target.value as ObligationInput["subjectType"])}
            className="field-input"
          >
            {SUBJECT_TYPES.map((v) => (
              <option key={v} value={v}>
                {t(`subjectType.${v}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label htmlFor="title">{t("form.labelTitle")}</label>
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required className="field-input" />
        </div>
        <div className="field-group">
          <label htmlFor="subjectLabel">{t("form.labelSubjectLabel")}</label>
          <input
            id="subjectLabel"
            value={subjectLabel}
            onChange={(e) => setSubjectLabel(e.target.value)}
            required
            className="field-input"
          />
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label htmlFor="area">{t("form.labelArea")}</label>
          <input id="area" value={area} onChange={(e) => setArea(e.target.value)} className="field-input" list="areas" />
          <datalist id="areas">
            {Array.from(new Set(state.obligations.map((o) => o.area).filter(Boolean))).map((a) => (
              <option key={a as string} value={a as string} />
            ))}
          </datalist>
        </div>
        <div className="field-group">
          <label htmlFor="siteId">{t("form.labelSite")}</label>
          <select id="siteId" value={siteId} onChange={(e) => setSiteId(e.target.value)} className="field-input">
            <option value="">{t("form.labelNoSite")}</option>
            {state.sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label htmlFor="validFrom">{t("form.labelValidFrom")}</label>
          <input
            id="validFrom"
            type="date"
            value={validFrom}
            onChange={(e) => setValidFrom(e.target.value)}
            className="field-input mono"
          />
        </div>
        <div className="field-group">
          <label htmlFor="validUntil">{t("form.labelValidUntil")}</label>
          <input
            id="validUntil"
            type="date"
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            required
            className="field-input mono"
          />
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label htmlFor="recurrence">{t("form.labelRecurrence")}</label>
          <select
            id="recurrence"
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value)}
            className="field-input"
          >
            {RECURRENCE_OPTIONS.map((opt) => (
              <option key={opt.labelKey} value={opt.value}>
                {t(opt.labelKey)}
              </option>
            ))}
          </select>
        </div>
        <div className="field-group">
          <label htmlFor="ownerId">{t("form.labelOwner")}</label>
          <select id="ownerId" value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="field-input">
            <option value="">{t("form.labelNoOwner")}</option>
            {state.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name || m.email}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="legalBasis">{t("documents.legalBasisLabel")}</label>
        <input
          id="legalBasis"
          value={legalBasis}
          onChange={(e) => setLegalBasis(e.target.value)}
          className="field-input"
          placeholder={state.tenant.country === "DE" ? "ArbSchG § 12 Abs. 1" : "HG 1425/2006 art. 95–100"}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn">
          {submitLabel}
        </button>
        <Link href={cancelHref} className="btn btn-ghost">
          {t("form.cancel")}
        </Link>
      </div>
    </form>
  );
}
