// "Echipă" — who has access to this register, with which role, and the one
// form that brings a colleague in. ADMIN-only, like settings.

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { pendingUserIds } from "@/lib/auth/invite";
import { listTeam } from "@/lib/data/members";
import { createTranslator } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";
import { PageHeader } from "@/components/app/PageHeader";
import { TeamList, type TeamRowVM } from "@/components/app/TeamList";
import {
  changeRoleAction,
  inviteMemberAction,
  removeMemberAction,
  resendInviteAction,
} from "./actions";

export const dynamic = "force-dynamic";

const ROLES = ["ADMIN", "MANAGER", "VIEWER"] as const;

export default async function TeamPage({
  searchParams,
}: {
  searchParams: { error?: string; notice?: string };
}) {
  const ctx = await requireCtx();
  if (!hasPermission(ctx, "member.manage")) redirect("/dashboard");

  const t = createTranslator(ctx.locale);
  const team = await listTeam(ctx);
  // The demo tenant's members are fixtures — no point asking auth about them.
  const pending = ctx.isDemo ? new Set<string>() : await pendingUserIds(team.map((m) => m.userId));

  const rows: TeamRowVM[] = team.map((m) => ({
    userId: m.userId,
    name: m.name,
    email: m.email,
    role: m.role,
    isSelf: m.isSelf,
    pending: pending.has(m.userId),
    ownedLabel: m.ownedCount > 0 ? plural(t, ctx.locale, "count.obligations", m.ownedCount) : null,
  }));

  return (
    <>
      <PageHeader title={t("team.title")} searchPlaceholder="" />

      {searchParams.error && <p className="alert-error">{searchParams.error}</p>}
      {searchParams.notice && <p className="alert-info">{searchParams.notice}</p>}

      <section className="card">
        <div className="card-h">
          <h2>{t("team.invite.title")}</h2>
        </div>
        <div className="card-body">
          <p className="team-intro">{t("team.intro")}</p>
          <form action={inviteMemberAction} className="team-invite">
            <div className="team-field grow">
              <label htmlFor="invite-email">{t("team.invite.email")}</label>
              <input
                id="invite-email"
                name="email"
                type="email"
                required
                autoComplete="off"
                placeholder={t("team.invite.emailPlaceholder")}
                className="field-input"
              />
            </div>
            <div className="team-field">
              <label htmlFor="invite-role">{t("team.invite.role")}</label>
              <select id="invite-role" name="role" defaultValue="MANAGER" className="field-input">
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`role.${r}`)} — {t(`team.roleHelp.${r}`)}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-sm" disabled={ctx.isDemo}>
              {t("team.invite.submit")}
            </button>
          </form>
        </div>
      </section>

      <section className="card">
        <div className="card-h">
          <h2>{t("team.members")}</h2>
          <span className="meta">{plural(t, ctx.locale, "team.membersCount", rows.length)}</span>
        </div>
        <TeamList
          rows={rows}
          roles={ROLES}
          readOnly={ctx.isDemo}
          tenantName={ctx.tenantName}
          t={t}
          actions={{
            changeRole: changeRoleAction,
            remove: removeMemberAction,
            resend: resendInviteAction,
          }}
        />
      </section>
    </>
  );
}
