"use client";

// Mirror of app/dashboard/team. Same TeamList, same rules — no self-edits,
// removing someone unassigns their obligations — against the in-memory team.
// Nothing is emailed; the page says so.

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { plural } from "@/lib/i18n/plural";
import { useSandbox, can } from "@/lib/sandbox/store";
import type { SandboxRole } from "@/lib/sandbox/seed";
import { PageHeader } from "@/components/app/PageHeader";
import { TeamList, type TeamRowVM } from "@/components/app/TeamList";

const ROLES: SandboxRole[] = ["ADMIN", "MANAGER", "VIEWER"];

export function TeamView() {
  const sb = useSandbox();
  const { t, s, locale, state } = sb;
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<SandboxRole>("MANAGER");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!can(state.role, "member.manage")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{s.viewerBlocked}</p>
        <Link href={sb.href("/register")} className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  function flash(ok: string | null, err: string | null) {
    setNotice(ok);
    setError(err);
  }

  function onInvite(e: FormEvent) {
    e.preventDefault();
    const result = sb.inviteMember(email, role);
    if (result.ok) {
      flash(`${t("team.flash.invited", { email: email.trim().toLowerCase() })} ${s.teamSandboxNote}`, null);
      setEmail("");
    } else {
      flash(null, result.error);
    }
  }

  const rows: TeamRowVM[] = state.members.map((m) => {
    const owned = state.obligations.filter((o) => o.ownerId === m.id).length;
    return {
      userId: m.id,
      name: m.name || null,
      email: m.email,
      role: m.role,
      isSelf: m.id === sb.me?.id,
      pending: Boolean(m.pending),
      ownedLabel: owned > 0 ? plural(t, locale, "count.obligations", owned) : null,
    };
  });

  const memberById = (fd: FormData) => state.members.find((m) => m.id === String(fd.get("userId")));

  return (
    <>
      <PageHeader title={t("team.title")} searchPlaceholder="" />

      {error && <p className="alert-error">{error}</p>}
      {notice && <p className="alert-info">{notice}</p>}

      <section className="card">
        <div className="card-h">
          <h2>{t("team.invite.title")}</h2>
        </div>
        <div className="card-body">
          <p className="team-intro">{t("team.intro")}</p>
          <form onSubmit={onInvite} className="team-invite">
            <div className="team-field grow">
              <label htmlFor="invite-email">{t("team.invite.email")}</label>
              <input
                id="invite-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("team.invite.emailPlaceholder")}
                className="field-input"
              />
            </div>
            <div className="team-field">
              <label htmlFor="invite-role">{t("team.invite.role")}</label>
              <select
                id="invite-role"
                value={role}
                onChange={(e) => setRole(e.target.value as SandboxRole)}
                className="field-input"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`role.${r}`)} — {t(`team.roleHelp.${r}`)}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-sm">
              {t("team.invite.submit")}
            </button>
          </form>
        </div>
      </section>

      <section className="card">
        <div className="card-h">
          <h2>{t("team.members")}</h2>
          <span className="meta">{plural(t, locale, "team.membersCount", rows.length)}</span>
        </div>
        <TeamList
          rows={rows}
          roles={ROLES}
          readOnly={false}
          tenantName={state.tenant.name}
          t={t}
          actions={{
            changeRole: (fd) => {
              const role = String(fd.get("role")) as SandboxRole;
              const m = memberById(fd);
              if (!m || !ROLES.includes(role)) return;
              sb.changeMemberRole(m.id, role);
              flash(t("team.flash.roleChanged"), null);
            },
            remove: (fd) => {
              const m = memberById(fd);
              if (!m) return;
              const unassigned = sb.removeMember(m.id);
              let msg = t("team.flash.removed", { email: m.email });
              if (unassigned > 0) msg += " " + plural(t, locale, "team.flash.unassigned", unassigned);
              flash(msg, null);
            },
            resend: (fd) => {
              const m = memberById(fd);
              if (m) flash(`${t("team.flash.invited", { email: m.email })} ${s.teamSandboxNote}`, null);
            },
          }}
        />
      </section>
    </>
  );
}
