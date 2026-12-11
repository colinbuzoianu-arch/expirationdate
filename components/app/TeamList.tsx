// The member rows on the team page. Presentational: every string comes in
// through t(), every action is a form posting to a server action handed in
// by the page — so the language test can render it with stub actions.
//
// Removal is two steps without any JavaScript: a <details> that opens onto
// the confirm button, so a mis-tap never removes anyone.

import type { Role } from "@prisma/client";
import { Mail, UserMinus } from "lucide-react";

/** "Elena Munteanu" → "EM". Local, not AppShell's: that one lives in a client module, and a Server Component can't call a function exported from one. */
function initialsOf(name: string): string {
  const words = name.replace(/@.*$/, "").trim().split(/[\s._-]+/).filter(Boolean);
  if (words.length === 0) return "–";
  return words
    .slice(0, 2)
    .map((w) => w.charAt(0).toLocaleUpperCase())
    .join("");
}

export type Translate = (key: string, vars?: Record<string, string | number>) => string;
type FormAction = (formData: FormData) => void | Promise<void>;

export interface TeamRowVM {
  userId: string;
  name: string | null;
  email: string;
  role: Role;
  isSelf: boolean;
  pending: boolean;
  /** "3 obligații" — null when they own none. */
  ownedLabel: string | null;
}

export function TeamList({
  rows,
  roles,
  readOnly,
  tenantName,
  t,
  actions,
}: {
  rows: TeamRowVM[];
  roles: readonly Role[];
  readOnly: boolean;
  tenantName: string;
  t: Translate;
  actions: { changeRole: FormAction; remove: FormAction; resend: FormAction };
}) {
  return (
    <ul className="team-list">
      {rows.map((m) => {
        const display = m.name ?? m.email;
        const editable = !m.isSelf && !readOnly;
        return (
          <li key={m.userId} className="team-row">
            <span className="team-ini" aria-hidden="true">
              {initialsOf(display)}
            </span>

            <div className="team-who">
              <span className="team-nm">
                {display}
                {m.isSelf && <span className="team-you"> {t("team.you")}</span>}
              </span>
              <span className="team-sub">
                {m.name ? m.email : null}
                {m.name && m.ownedLabel ? " · " : null}
                {m.ownedLabel}
              </span>
              {m.pending && <span className="chip-st c-soon team-pending">{t("team.pending")}</span>}
            </div>

            <div className="team-ctl">
              {editable ? (
                <form action={actions.changeRole} className="team-role">
                  <input type="hidden" name="userId" value={m.userId} />
                  <select
                    name="role"
                    defaultValue={m.role}
                    aria-label={t("team.changeRole", { name: display })}
                    className="field-input"
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {t(`role.${r}`)}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn btn-sm btn-ghost">
                    {t("team.save")}
                  </button>
                </form>
              ) : (
                <span className="team-rolelabel">{t(`role.${m.role}`)}</span>
              )}

              {editable && m.pending && (
                <form action={actions.resend}>
                  <input type="hidden" name="userId" value={m.userId} />
                  <button
                    type="submit"
                    className="btn-icon"
                    title={t("team.resend")}
                    aria-label={t("team.resendFor", { name: display })}
                  >
                    <Mail size={16} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </form>
              )}

              {editable && (
                <details className="team-remove">
                  <summary
                    className="btn-icon"
                    title={t("team.remove")}
                    aria-label={t("team.removeFor", { name: display })}
                  >
                    <UserMinus size={16} strokeWidth={1.8} aria-hidden="true" />
                  </summary>
                  <form action={actions.remove} className="team-confirm">
                    <input type="hidden" name="userId" value={m.userId} />
                    <p>{t("team.removeConfirm", { name: display, tenant: tenantName })}</p>
                    <button type="submit" className="btn btn-sm btn-danger">
                      {t("team.removeYes")}
                    </button>
                  </form>
                </details>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
