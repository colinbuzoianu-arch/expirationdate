// Shared between the obligation detail page and the PDF audit export — one
// place decides what an AuditLog row reads like as a sentence, so the two
// never drift apart.

import { formatDate } from "./format";

function dateValue(v: unknown): string {
  if (typeof v === "string") return formatDate(new Date(v));
  if (v instanceof Date) return formatDate(v);
  return "—";
}

export function summarizeAudit(entry: {
  action: string;
  before: unknown;
  after: unknown;
}): string {
  const before = (entry.before ?? {}) as Record<string, unknown>;
  const after = (entry.after ?? {}) as Record<string, unknown>;

  if (entry.action === "obligation.created") return "created";
  if (entry.action === "obligation.deleted") return "deleted";
  if (entry.action === "evidence.uploaded") {
    const fileName = after.fileName;
    return typeof fileName === "string" ? `evidence uploaded — ${fileName}` : "evidence uploaded";
  }
  if (entry.action === "evidence.ocr_dismissed") {
    return `certificate read dismissed (${String(after.confidence ?? "—")} confidence)`;
  }
  if (entry.action === "document.generated") {
    const title = String(after.title ?? "a document");
    return `generated "${title}" — draft, tracked for review`;
  }
  if (entry.action === "obligation.date_extracted") {
    const from = dateValue(before.validUntil);
    const to = dateValue(after.validUntil);
    const confidence = String(after.confidence ?? "—");
    return from !== to
      ? `valid until ${from} → ${to} · read from certificate (${confidence} confidence)`
      : `read from certificate (${confidence} confidence)`;
  }

  if ("validUntil" in before && "validUntil" in after) {
    const from = dateValue(before.validUntil);
    const to = dateValue(after.validUntil);
    if (from !== to) return `valid until ${from} → ${to}`;
  }

  if (entry.action === "obligation.updated") {
    const changed = Object.keys(after).filter(
      (k) => k !== "updatedAt" && JSON.stringify(before[k]) !== JSON.stringify(after[k])
    );
    return changed.length > 0 ? `updated ${changed.join(", ")}` : "updated";
  }

  return entry.action;
}
