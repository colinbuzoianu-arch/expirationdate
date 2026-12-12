// "Confidențialitate și GDPR" — answering a data-subject request. Find the
// person by name and/or email, see everything the register holds about them,
// download it as one JSON file (access, portability), or anonymise them
// (erasure). ADMIN-only, like the team page.

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { exportCounts, findPersonalData, subjectRef, type PersonMatch } from "@/lib/data/privacy";
import { friendlyMessage } from "@/lib/actions/errors";
import { createTranslator } from "@/lib/i18n";
import { formatDataDate } from "@/lib/i18n/dates";
import { PageHeader } from "@/components/app/PageHeader";
import { eraseAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: { name?: string; email?: string; notice?: string; error?: string };
}) {
  const ctx = await requireCtx();
  if (!hasPermission(ctx, "member.manage")) redirect("/dashboard");
  const t = createTranslator(ctx.locale);

  const asked = Boolean(searchParams.name?.trim() || searchParams.email?.trim());
  let match: PersonMatch | null = null;
  let searchError: string | null = null;
  if (asked) {
    try {
      match = await findPersonalData(ctx, { name: searchParams.name, email: searchParams.email });
    } catch (err) {
      searchError = friendlyMessage(err, ctx.locale);
    }
  }

  const counts = match ? exportCounts(match) : null;
  const empty = counts && Object.values(counts).every((n) => n === 0) && !match?.isFallbackRecipient;
  const qs = new URLSearchParams();
  if (match?.query.name) qs.set("name", match.query.name);
  if (match?.query.email) qs.set("email", match.query.email);
  const replacement = match ? t("privacy.anonymised", { ref: subjectRef(match.query).slice(0, 6) }) : "";

  return (
    <>
      <PageHeader title={t("privacy.title")} searchPlaceholder="" />
      <p className="pg-intro">{t("privacy.intro")}</p>

      {searchParams.error && <p className="alert-error">{searchParams.error}</p>}
      {searchParams.notice && <p className="alert-info">{searchParams.notice}</p>}

      <section className="card">
        <div className="card-h">
          <h2>{t("privacy.find.title")}</h2>
        </div>
        <div className="card-body">
          <form method="get" className="team-invite">
            <div className="team-field grow">
              <label htmlFor="p-name">{t("privacy.find.name")}</label>
              <input id="p-name" name="name" defaultValue={searchParams.name ?? ""} placeholder={t("privacy.find.namePlaceholder")} className="field-input" />
            </div>
            <div className="team-field grow">
              <label htmlFor="p-email">{t("privacy.find.email")}</label>
              <input id="p-email" name="email" type="email" defaultValue={searchParams.email ?? ""} placeholder={t("team.invite.emailPlaceholder")} className="field-input" />
            </div>
            <button type="submit" className="btn btn-sm">
              {t("privacy.find.submit")}
            </button>
          </form>
          <p className="no-health">{t("privacy.find.help")}</p>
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
                  {t("privacy.result.account", { email: match.account.email, role: t(`role.${match.account.role ?? "VIEWER"}`) })}
                  {match.account.otherTenants > 0 && (
                    <span className="priv-sub"> {t("privacy.result.accountOther", { count: match.account.otherTenants })}</span>
                  )}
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
                      <a href={`/dashboard/obligations/${o.id}`}>{o.title}</a>
                      <span className="priv-sub">
                        {" "}
                        · {o.subjectLabel} · {formatDataDate(o.validUntil, ctx.locale)}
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
                  <a href={`/dashboard/privacy/export?${qs.toString()}`} className="btn btn-sm btn-ghost" style={{ marginTop: 10 }}>
                    {t("privacy.export.button")}
                  </a>
                </div>

                <div>
                  <h3>{t("privacy.erase.title")}</h3>
                  <p className="no-health">{t("privacy.erase.help", { replacement })}</p>
                  <details className="priv-erase">
                    <summary className="btn btn-sm btn-ghost">{t("privacy.erase.button")}…</summary>
                    <form action={eraseAction} className="priv-erase-form">
                      <input type="hidden" name="name" value={match.query.name ?? ""} />
                      <input type="hidden" name="email" value={match.query.email ?? ""} />
                      <label className="bulk-all">
                        <input type="checkbox" name="deleteFiles" value="1" />
                        {t("privacy.erase.files")}
                      </label>
                      <label className="bulk-all">
                        <input type="checkbox" name="confirm" value="1" required />
                        {t("privacy.erase.confirm")}
                      </label>
                      <button type="submit" className="btn btn-sm btn-danger" disabled={ctx.isDemo}>
                        {t("privacy.erase.button")}
                      </button>
                    </form>
                  </details>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
