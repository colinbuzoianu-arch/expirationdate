import type { Role } from "@prisma/client";
import { ForbiddenError } from "@/lib/errors";

export type Permission =
  | "obligation.view"
  | "obligation.export"
  | "obligation.create"
  | "obligation.update"
  | "obligation.delete"
  | "site.manage"
  | "member.manage"
  | "tenant.settings"
  | "audit.export";

// | Action                       | ADMIN | MANAGER | VIEWER |
// |-------------------------------|:-----:|:-------:|:------:|
// | View obligations, export CSV  |   ✓   |    ✓    |   ✓    |
// | Create / edit obligations     |   ✓   |    ✓    |   —    |
// | Delete obligations            |   ✓   |    —    |   —    |
// | Manage sites                  |   ✓   |    ✓    |   —    |
// | Invite / manage members       |   ✓   |    —    |   —    |
// | Tenant settings               |   ✓   |    —    |   —    |
// | Export audit report (PDF)     |   ✓   |    ✓    |   —    |
const MATRIX: Record<Role, ReadonlySet<Permission>> = {
  ADMIN: new Set([
    "obligation.view",
    "obligation.export",
    "obligation.create",
    "obligation.update",
    "obligation.delete",
    "site.manage",
    "member.manage",
    "tenant.settings",
    "audit.export",
  ]),
  MANAGER: new Set([
    "obligation.view",
    "obligation.export",
    "obligation.create",
    "obligation.update",
    "site.manage",
    "audit.export",
  ]),
  VIEWER: new Set(["obligation.view", "obligation.export"]),
};

/** Non-throwing variant — for the UI to decide whether to render a button. */
export function hasPermission(
  ctx: { role: Role },
  permission: Permission
): boolean {
  // Fail closed: a role missing from MATRIX (shouldn't happen — Role is an
  // enum — but if the enum ever grows without updating MATRIX) gets nothing.
  return MATRIX[ctx.role]?.has(permission) ?? false;
}

/** The data-layer variant — throws rather than returning false. */
export function can(ctx: { role: Role }, permission: Permission): void {
  if (!hasPermission(ctx, permission)) throw new ForbiddenError();
}
