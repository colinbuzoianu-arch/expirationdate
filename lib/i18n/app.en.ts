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
  "demo.body": "You're looking at a fictional site. Most changes are disabled — except generating a draft document, so you can try that for real.",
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
  "detail.evidenceUploadButton": "Upload evidence",
  "detail.evidenceUploading": "Uploading…",
  "detail.evidenceUploadFailed": "Upload failed. Please try again.",
  "detail.evidenceTooLarge": "File is too large (max 20 MB).",
  "detail.evidenceUnsupported": "Unsupported file type — use PDF, JPG, PNG, or WEBP.",
  "detail.evidenceView": "View",
  "detail.evidenceViewFailed": "Could not open this file. Please try again.",
  "detail.auditTitle": "Audit history",
  "detail.auditEmpty": "No changes recorded yet.",
  "detail.alertHistoryTitle": "Alert history",
  "detail.alertHistoryEmpty": "No alerts sent yet.",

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

  // --- Certificate reading (lib/ocr/*) ------------------------------------
  "ocr.error.generic": "Certificate reading is temporarily unavailable.",
  "ocr.error.timeout": "Certificate reading timed out. Try again or enter the date manually.",
  "ocr.error.fileTooLarge": "This file is too large to read (max 20 MB).",
  "ocr.error.obligationLimitReached": "This obligation has already used its 5 certificate reads. Enter the date manually.",
  "ocr.error.tenantLimitReached": "Your account has reached its monthly certificate-reading limit. Try again next month.",
  "ocr.readButton": "Read certificate dates",
  "ocr.reading": "Reading…",
  "ocr.demoTooltip": "Available on live accounts",
  "ocr.resultTitle": "Certificate reading",
  "ocr.fieldValidUntil": "Valid until",
  "ocr.fieldIssuedOn": "Issued on",
  "ocr.fieldIssuer": "Issuer",
  "ocr.fieldReference": "Reference",
  "ocr.confidenceHigh": "high",
  "ocr.confidenceMedium": "medium",
  "ocr.confidenceLow": "low",
  "ocr.lowConfidenceWarning": "The model is uncertain. Please verify the date manually.",
  "ocr.noDatesFound": "No dates found in this document. You can enter the date manually.",
  "ocr.apply": "Apply to obligation",
  "ocr.applying": "Applying…",
  "ocr.dismiss": "Dismiss",
  "ocr.applySuccess": "Obligation updated from the certificate.",

  // --- Register builder (lib/catalogue/*) ---------------------------------
  "setup.title": "Build your register",
  "setup.intro": "Ten questions about your site. GED returns the obligations that apply to you, each with its legal basis — you review, edit, and confirm before anything is saved.",
  "setup.submit": "Build my register",
  "setup.submitting": "Matching against the catalogue…",
  "setup.reRunTitle": "Update your answers",
  "setup.reRunBody": "You already have {count} obligations from a previous run. Update your answers below to check for new ones — nothing already in your register will be duplicated or removed.",
  "setup.reRunSubmit": "Check for new obligations",
  "setup.demoTitle": "How Metalica Vest built its register",
  "setup.demoBody": "This is the demo tenant — its answers are shown for illustration only. Get early access to run this for your own site.",
  "setup.reviewTitle": "Your proposed register",
  "setup.reviewSummaryNew": "{count} new obligations proposed.",
  "setup.reviewSummaryExisting": "{count} already in your register — not shown again.",
  "setup.reviewEmpty": "No new obligations to propose — your register already covers everything these answers trigger.",
  "setup.confirm": "Add checked obligations to my register",
  "setup.confirming": "Adding to your register…",
  "setup.editToggle": "Edit",
  "setup.editClose": "Done",
  "setup.fieldTitle": "Title",
  "setup.fieldArea": "Area",
  "setup.fieldValidUntil": "Valid until",
  "setup.legalBasisNote": "Every obligation traces to a real legal reference we maintain by hand. The model maps your site to the catalogue; it never invents an article number.",
  "setup.comingSoon": "Austrian / Swiss obligations are coming soon. You can add obligations manually.",
  "setup.backToDashboard": "← Back to register",
  "setup.forbidden": "Only Admins and Managers can build the register.",
  "setup.successBanner": "{count} obligations added to your register.",
  "setup.error.missingDate": "Every checked obligation needs a valid-until date before you confirm.",
  "setup.error.nothingSelected": "Check at least one obligation before confirming.",

  "intake.country.label": "Country",
  "intake.industry.label": "Industry",
  "intake.headcount.label": "Headcount",
  "intake.headcount.help": "How many people work at this site?",
  "intake.sites.label": "Number of sites",
  "intake.sites.help": "How many physical locations does this registration cover?",
  "intake.has_lifting_equipment.label": "Do you have lifting equipment?",
  "intake.lifting_types.label": "Which kinds?",
  "intake.has_pressure_vessels.label": "Do you have pressure vessels?",
  "intake.has_chemicals.label": "Do you work with hazardous chemicals?",
  "intake.has_work_at_height.label": "Is there work at height?",
  "intake.has_electrical_installations.label": "Do you have electrical installations?",
  "intake.boolean.yes": "Yes",
  "intake.boolean.no": "No",

  // --- Tenant settings ------------------------------------------------------
  "settings.title": "Alert settings",
  "settings.alertsEnabled": "Send reminder and overdue emails",
  "settings.alertRecipient": "Fallback recipient",
  "settings.alertRecipientHelp": "Used when an obligation has no owner assigned.",
  "settings.alertRecipientPlaceholder": "ehs-manager@yourcompany.com",
  "settings.save": "Save settings",
  "nav.settings": "Settings",

  // --- Exports (lib/export/*) ------------------------------------------------
  "export.csv": "Export CSV",
  "export.pdf": "Export audit report (PDF)",

  // --- Document generator (lib/documents/*) ----------------------------------
  "documents.generateButton": "Generate document",
  "documents.selectTitle": "Choose a document to draft",
  "documents.generate": "Generate",
  "documents.generating": "Generating…",
  "documents.saveTracking": "Save & track review",
  "documents.saving": "Saving…",
  "documents.discard": "Discard",
  "documents.saveSuccess": "Saved — a review obligation now tracks this document in your register.",
  "documents.error.templateNotAvailable": "This document type isn't available for your country yet.",
  "documents.error.obligationLimitReached": "This obligation has already generated its 10 documents.",
  "documents.error.tenantLimitReached": "Your account has reached its monthly document-generation limit. Try again next month.",
  "documents.error.timeout": "Document generation timed out. Please try again.",
  "documents.error.generic": "Document generation is temporarily unavailable.",
  "documents.sectionTitle": "Generated documents",
  "documents.empty": "No documents generated yet.",
  "documents.download": "Download .md",
  "documents.reviewLink": "Review tracked as \"{title}\", due {date}",
  "documents.legalBasisLabel": "Legal basis",
} as const;

export type I18nKey = keyof typeof en;

/**
 * Accepts any known I18nKey (with autocomplete) or an arbitrary string — the
 * intake questionnaire is data-driven (lib/catalogue/intake.ts), so its
 * label/option keys can't be literal-typed at the call site. Falls back to
 * the raw key if nothing matches, rather than throwing.
 */
export function t(key: I18nKey | (string & {}), vars?: Record<string, string | number>): string {
  const template = (en as Record<string, string>)[key] ?? key;
  if (!vars) return template;
  return Object.entries(vars).reduce((str, [k, v]) => str.replace(`{${k}}`, String(v)), template);
}
