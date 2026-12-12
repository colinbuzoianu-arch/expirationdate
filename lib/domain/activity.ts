// What kinds of thing show up in "recent activity", and which audit action
// maps to which. Kept in the domain rather than next to the Prisma read,
// because the sandbox stamps the same kinds onto its in-memory audit trail
// and the feed component keys its icons off them.

export type ActivityKind =
  | "renewed"
  | "created"
  | "updated"
  | "deleted"
  | "evidence"
  | "extracted"
  | "document"
  | "alert"
  | "settings"
  | "team"
  | "digest"
  | "other";

/** AuditLog.action → kind. Anything unmapped is "other". */
export const KIND_BY_ACTION: Record<string, ActivityKind> = {
  "obligation.renewed": "renewed",
  "obligation.created": "created",
  "obligation.updated": "updated",
  "obligation.deleted": "deleted",
  "obligation.date_extracted": "extracted",
  "evidence.uploaded": "evidence",
  "document.generated": "document",
  "tenant.settings_updated": "settings",
  "evidence.removed_medical": "evidence",
  "member.invited": "team",
  "member.role_changed": "team",
  "member.removed": "team",
  "digest.sent": "digest",
  "gdpr.export": "settings",
  "channels.updated": "settings",
  "gdpr.erasure": "settings",
};

export function kindForAction(action: string): ActivityKind {
  return KIND_BY_ACTION[action] ?? "other";
}
