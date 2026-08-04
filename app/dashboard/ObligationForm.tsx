import { ObligationType, SubjectType } from "@prisma/client";
import { RECURRENCE_OPTIONS } from "@/lib/domain/recurrence";
import { t } from "@/lib/i18n/app.en";

function humanize(value: string): string {
  const lower = value.replace(/_/g, " ").toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export interface ObligationFormDefaults {
  type?: ObligationType;
  subjectType?: SubjectType;
  subjectLabel?: string;
  title?: string;
  area?: string;
  siteId?: string;
  issuedOn?: string;
  validFrom?: string;
  validUntil?: string;
  recurrence?: string;
  ownerId?: string;
}

export function ObligationForm({
  action,
  sites,
  members,
  errorMessage,
  submitLabel,
  cancelHref,
  defaults = {},
}: {
  action: (formData: FormData) => Promise<void>;
  sites: { id: string; name: string }[];
  members: { id: string; name: string | null; email: string }[];
  errorMessage?: string;
  submitLabel: string;
  cancelHref: string;
  defaults?: ObligationFormDefaults;
}) {
  return (
    <form action={action} className="detail-card">
      {errorMessage && <p className="alert-error">{errorMessage}</p>}

      <div className="field-row">
        <div className="field-group">
          <label htmlFor="type">{t("form.labelType")}</label>
          <select id="type" name="type" defaultValue={defaults.type ?? ObligationType.TRAINING} className="field-input">
            {Object.values(ObligationType).map((v) => (
              <option key={v} value={v}>
                {humanize(v)}
              </option>
            ))}
          </select>
        </div>
        <div className="field-group">
          <label htmlFor="subjectType">{t("form.labelSubjectType")}</label>
          <select
            id="subjectType"
            name="subjectType"
            defaultValue={defaults.subjectType ?? SubjectType.PERSON}
            className="field-input"
          >
            {Object.values(SubjectType).map((v) => (
              <option key={v} value={v}>
                {humanize(v)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label htmlFor="title">{t("form.labelTitle")}</label>
          <input
            id="title"
            name="title"
            required
            defaultValue={defaults.title ?? ""}
            className="field-input"
          />
        </div>
        <div className="field-group">
          <label htmlFor="subjectLabel">{t("form.labelSubjectLabel")}</label>
          <input
            id="subjectLabel"
            name="subjectLabel"
            required
            defaultValue={defaults.subjectLabel ?? ""}
            className="field-input"
          />
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label htmlFor="area">{t("form.labelArea")}</label>
          <input id="area" name="area" defaultValue={defaults.area ?? ""} className="field-input" />
        </div>
        <div className="field-group">
          <label htmlFor="siteId">{t("form.labelSite")}</label>
          <select id="siteId" name="siteId" defaultValue={defaults.siteId ?? ""} className="field-input">
            <option value="">{t("form.labelNoSite")}</option>
            {sites.map((s) => (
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
            name="validFrom"
            type="date"
            defaultValue={defaults.validFrom ?? ""}
            className="field-input mono"
          />
        </div>
        <div className="field-group">
          <label htmlFor="validUntil">{t("form.labelValidUntil")}</label>
          <input
            id="validUntil"
            name="validUntil"
            type="date"
            required
            defaultValue={defaults.validUntil ?? ""}
            className="field-input mono"
          />
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label htmlFor="recurrence">{t("form.labelRecurrence")}</label>
          <select id="recurrence" name="recurrence" defaultValue={defaults.recurrence ?? ""} className="field-input">
            {RECURRENCE_OPTIONS.map((o) => (
              <option key={o.label} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field-group">
          <label htmlFor="ownerId">{t("form.labelOwner")}</label>
          <select id="ownerId" name="ownerId" defaultValue={defaults.ownerId ?? ""} className="field-input">
            <option value="">{t("form.labelNoOwner")}</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name ?? m.email}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn">
          {submitLabel}
        </button>
        <a href={cancelHref} className="btn btn-ghost">
          {t("form.cancel")}
        </a>
      </div>
    </form>
  );
}
