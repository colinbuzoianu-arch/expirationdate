// English-only for this pass. Flat keyed object, not nested — RO/DE later is
// a translation job (copy this file, translate the values), never a refactor
// of the components that read it. No UI copy in app/dashboard/** JSX; it all
// comes from here.
export const en = {
  "nav.title": "Compliance radar",
  "nav.back": "← Back to site",
  "nav.signOut": "Sign out",
  "nav.newObligation": "New obligation",

  "demo.title": "Demo data.",
  "demo.body": "You're looking at a fictional site. Nothing here can be changed.",
  "demo.cta": "Get early access →",

  "stats.valid": "Valid — comfortably ahead",
  "stats.soon": "Expiring in the next {days} days",
  "stats.overdue": "Overdue — act now",

  "tabs.all": "All",
  "tabs.allAreas": "All areas",

  "search.placeholder": "Search obligations…",

  "table.obligation": "Obligation",
  "table.area": "Area",
  "table.validUntil": "Valid until",
  "table.status": "Status",

  "status.valid": "VALID",
  "status.soon": "{days} DAYS",
  "status.overdue": "OVERDUE",

  "pagination.prev": "← Previous",
  "pagination.next": "Next →",
  "pagination.summary": "Page {page} of {totalPages}",

  "emptyFilter.message": "No obligations match this filter.",

  "emptyRegister.title": "Your register is empty.",
  "emptyRegister.body": "Add obligations one at a time, or let GED build the whole thing from ten questions about your site.",
  "emptyRegister.addFirst": "Add your first obligation",
  "emptyRegister.buildRegister": "Build my register from ten questions",
  "badge.earlyAccess": "Early access",

  "detail.back": "← Back to register",
  "detail.edit": "Edit",
  "detail.renew": "Renew",
  "detail.renewHint": "Renewing sets valid until {date}",
  "detail.renewPickDate": "This obligation has no recurrence — pick the new valid-until date.",
  "detail.fieldType": "Type",
  "detail.fieldSubjectType": "Subject type",
  "detail.fieldSubject": "Subject",
  "detail.fieldArea": "Area",
  "detail.fieldSite": "Site",
  "detail.fieldOwner": "Owner",
  "detail.fieldRecurrence": "Recurrence",
  "detail.fieldIssuedOn": "Issued on",
  "detail.fieldValidFrom": "Valid from",
  "detail.fieldValidUntil": "Valid until",
  "detail.evidenceTitle": "Evidence",
  "detail.evidenceEmpty": "No evidence uploaded yet.",
  "detail.auditTitle": "Audit history",
  "detail.auditEmpty": "No changes recorded yet.",

  "form.newTitle": "New obligation",
  "form.editTitle": "Edit obligation",
  "form.labelType": "Type",
  "form.labelSubjectType": "Subject type",
  "form.labelSubjectLabel": "Subject",
  "form.labelTitle": "Title",
  "form.labelArea": "Area",
  "form.labelSite": "Site",
  "form.labelValidFrom": "Valid from",
  "form.labelValidUntil": "Valid until",
  "form.labelRecurrence": "Recurrence",
  "form.labelOwner": "Owner",
  "form.labelNoSite": "No site",
  "form.labelNoOwner": "Unassigned",
  "form.submitCreate": "Create obligation",
  "form.submitSave": "Save changes",
  "form.cancel": "Cancel",

  "error.demoReadOnly": "This is a read-only demo. Get early access to use your own register.",
  "error.forbidden": "You don't have permission to do that.",
  "error.notFound": "That obligation could not be found.",
  "error.generic": "Something went wrong. Please try again.",
  "error.validation": "Please check the highlighted fields.",
} as const;

export type I18nKey = keyof typeof en;

/** `t("stats.soon", { days: 60 })` → "Expiring in the next 60 days" */
export function t(key: I18nKey, vars?: Record<string, string | number>): string {
  const template = en[key];
  if (!vars) return template;
  return Object.entries(vars).reduce(
    (str, [k, v]) => str.replace(`{${k}}`, String(v)),
    template as string
  );
}
