"use client";

// Mirror of app/dashboard/privacy. Same page, same strings, same rules
// (admin only, an account is found by email, erasure anonymises rather than
// deletes, you cannot erase yourself) — against the in-memory register. The
// export is built in the browser; erasure changes only this tab's data.

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSandbox, can } from "@/lib/sandbox/store";
import { formatDataDate } from "@/lib/i18n/dates";
import { PageHeader } from "@/components/app/PageHeader";
import {
  buildSandboxExport,
  findInSandbox,
  isQueryError,
  normalizeSandboxQuery,
  sandboxCounts,
  sandboxSubjectRef,
  suggestedPeople,
  type SandboxPersonQuery,
} from "@/lib/sandbox/privacy";

export function PrivacyView() {
  const sb = useSandbox();
  const { t, s, locale, state } = sb;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [query, setQuery] = useState<SandboxPersonQuery | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteFiles, setDeleteFiles] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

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

  function search(raw: { name?: string; email?: string }) {
    setNotice(null);
    setError(null);
    const q = normalizeSandboxQuery(raw);
    if (isQueryError(q)) {
      setQuery(null);
      setSearchError(q.key === "privacy.error.nameTooShort" ? t(q.key, { min: q.min }) : t(q.key));
      return;
    }
    setSearchError(null);
    setQuery(q);
    setConfirmed(false);
    setDeleteFiles(false);
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    search({ name, email });
  }

  function tryPerson(p: { name?: string; email?: string }) {
    setName(p.name ?? "");
    setEmail(p.email ?? "");
    search(p);
  }

  const match = query ? findInSandbox(state, query) : null;
  const counts = match ? sandboxCounts(match) : null;
  const empty = counts && Object.values(counts).every((n) => n === 0) && !match?.isFallbackRecipient;
  const ref = query ? sandboxSubjectRef(query) : "";
  const replacement = query ? t("privacy.anonymised", { ref }) : "";

  function onExport() {
    if (!match) return;
    const json = JSON.stringify(buildSandboxExport(match, state.tenant.name), null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ged-export-${ref}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function onErase(e: FormEvent) {
    e.preventDefault();
    if (!query || !confirmed) return;
    const out = sb.erasePerson(query, { deleteEvidenceFiles: deleteFiles, replacement });
    if ("error" in out) {
      setError(t("team.error.self"));
      return;
    }
    setNotice(
      t("privacy.erase.done", {
        obligations: out.obligationsAnonymised + out.obligationsUnassigned,
        documents: out.documentsAnonymised,
        audit: out.auditAnonymised,
        alerts: out.alertsAnonymised,
        files: out.filesDeleted,
      }) + (out.membershipRemoved ? ` ${t("privacy.erase.accountDeleted")}` : "")
    );
    setError(null);
    setQuery(null);
    setName("");
    setEmail("");
  }

  const suggestions = suggestedPeople(state, sb.me?.id ?? null);

  return (
    <>
      <PageHeader title={t("privacy.title")} searchPlaceholder="" />
      <p className="pg-intro">{t("privacy.intro")}</p>

      {error && <p className="alert-error">{error}</p>}
      {notice && <p className="alert-info">{notice}</p>}

      <section className="card">
        <div className="card-h">
          <h2>{t("privacy.find.title")}</h2>
        </div>
        <div className="card-body">
          <form onSubmit={onSearch} className="team-invite">
            <div className="team-field grow">
              <label htmlFor="p-name">{t("privacy.find.name")}</label>
              <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("privacy.find.namePlaceholder")} className="field-input" />
            </div>
            <div className="team-field grow">
              <label htmlFor="p-email">{t("privacy.find.email")}</label>
              <input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("team.invite.emailPlaceholder")} className="field-input" />
            </div>
            <button type="submit" className="btn btn-sm">
              {t("privacy.find.submit")}
            </button>
          </form>
          <p className="no-health">{t("privacy.find.help")}</p>
          {suggestions.length > 0 && (
            <p className="priv-try">
              {s.privacyTry}{" "}
              {suggestions.map((p) => (
                <button key={`${p.name}|${p.email}`} type="button" className="priv-chip" onClick={() => tryPerson(p)}>
                  {p.name}
                  {p.email ? ` · ${p.email}` : ""}
                </button>
              ))}
            </p>
          )}
          {searchError && <p className="alert-error" style={{ marginTop: 12 }}>{searchError}</p>}
        </div>
      </section>

      {match && counts && (
        <section className="card">
          <div className="card-h">
            <h2>{t("privacy.result.title")}</h2>
          </div>
          {empty ? (
            <p className="empty-filter">{t("privacy.result.none")}</p>
          ) : (
            <div className="card-body priv-body">
              {match.account && (
                <p className="priv-line">
                  {t("privacy.result.account", { email: match.account.email, role: t(`role.${match.account.role}`) })}
                </p>
              )}
              {match.isFallbackRecipient && <p className="priv-line">{t("privacy.result.fallback")}</p>}

              <dl className="priv-counts">
                {(
                  [
                    ["privacy.count.obligations", counts.obligations],
                    ["privacy.count.files", counts.evidenceFiles],
                    ["privacy.count.documents", counts.documents],
                    ["privacy.count.audit", counts.auditEntries],
                    ["privacy.count.alerts", counts.alerts],
                  ] as const
                ).map(([key, n]) => (
                  <div key={key}>
                    <dt>{t(key)}</dt>
                    <dd>{n}</dd>
                  </div>
                ))}
              </dl>

              {match.obligations.length > 0 && (
                <ul className="priv-list">
                  {match.obligations.map((o) => (
                    <li key={o.id}>
                      <Link href={sb.href(`/obligations/${o.id}`)}>{o.title}</Link>
                      <span className="priv-sub">
                        {" "}
                        · {o.subjectLabel} · {formatDataDate(new Date(`${o.validUntil}T00:00:00Z`), locale)}
                        {o.owned ? ` · ${t("privacy.tag.owner")}` : ""}
                        {o.named ? ` · ${t("privacy.tag.named")}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="priv-actions">
                <div>
                  <h3>{t("privacy.export.title")}</h3>
                  <p className="no-health">{t("privacy.export.help")}</p>
                  <button type="button" onClick={onExport} className="btn btn-sm btn-ghost" style={{ marginTop: 10 }}>
                    {t("privacy.export.button")}
                  </button>
                </div>

                <div>
                  <h3>{t("privacy.erase.title")}</h3>
                  <p className="no-health">{t("privacy.erase.help", { replacement })}</p>
                  <details className="priv-erase">
                    <summary className="btn btn-sm btn-ghost">{t("privacy.erase.button")}…</summary>
                    <form onSubmit={onErase} className="priv-erase-form">
                      <label className="bulk-all">
                        <input type="checkbox" checked={deleteFiles} onChange={(e) => setDeleteFiles(e.target.checked)} />
                        {t("privacy.erase.files")}
                      </label>
                      <label className="bulk-all">
                        <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} required />
                        {t("privacy.erase.confirm")}
                      </label>
                      <button type="submit" className="btn btn-sm btn-danger" disabled={!confirmed}>
                        {t("privacy.erase.button")}
                      </button>
                    </form>
                  </details>
                </div>
              </div>
              <p className="no-health">{s.privacySandboxNote}</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
