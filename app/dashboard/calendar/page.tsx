// "Calendar" — subscribe to the expiry dates from Outlook, Google or an
// iPhone. Two feeds: what I own (with a reminder a week before) and the
// whole register. Open to every role: a Viewer can see the register, so they
// can see it in their calendar too.

import { CalendarPlus } from "lucide-react";
import { requireCtx } from "@/lib/auth/session";
import { getOrCreateCalendarNonce } from "@/lib/calendar/prefs";
import { calendarToken, type CalendarScope } from "@/lib/calendar/token";
import { feedPath, MINE_ALARM_DAYS } from "@/lib/calendar/feed";
import { createTranslator } from "@/lib/i18n";
import { PageHeader } from "@/components/app/PageHeader";
import { CopyField } from "@/components/app/CopyField";
import { resetCalendarLinksAction } from "./actions";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://getexpirationdate.com";

function links(httpsUrl: string, name: string) {
  const webcal = httpsUrl.replace(/^https?:\/\//, "webcal://");
  return {
    https: httpsUrl,
    webcal,
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
    outlook: `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(httpsUrl)}&name=${encodeURIComponent(name)}`,
  };
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: { notice?: string; error?: string };
}) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  const secret = process.env.CRON_SECRET;

  let nonce: string | null = null;
  if (secret) {
    try {
      nonce = await getOrCreateCalendarNonce(ctx.userId);
    } catch (err) {
      console.error("Calendar page: reading the link nonce failed:", err);
    }
  }

  const feeds =
    nonce && secret
      ? (["mine", "all"] as const).map((scope: CalendarScope) => {
          const token = calendarToken(
            { userId: ctx.userId, tenantId: ctx.tenantId, scope, nonce: nonce as string },
            secret
          );
          const name = t(`calendar.name.${scope}`, { tenant: ctx.tenantName });
          return {
            scope,
            title: t(`calendar.scope.${scope}.title`),
            help: t(`calendar.scope.${scope}.help`, { tenant: ctx.tenantName, days: MINE_ALARM_DAYS }),
            ...links(`${SITE_URL}${feedPath(token)}`, name),
          };
        })
      : null;

  return (
    <>
      <PageHeader title={t("calendar.title")} searchPlaceholder="" />
      <p className="pg-intro">{t("calendar.intro")}</p>

      {searchParams.error && <p className="alert-error">{searchParams.error}</p>}
      {searchParams.notice && <p className="alert-info">{searchParams.notice}</p>}

      {!feeds ? (
        <section className="card">
          <p className="empty-filter">{t("calendar.unavailable")}</p>
        </section>
      ) : (
        <>
          {feeds.map((f) => (
            <section key={f.scope} className="card">
              <div className="card-h">
                <h2 className="subj-h">
                  <CalendarPlus size={18} strokeWidth={1.8} aria-hidden="true" />
                  {f.title}
                </h2>
              </div>
              <div className="card-body cal-body">
                <p className="cal-help">{f.help}</p>
                <div className="cal-buttons">
                  <a href={f.outlook} target="_blank" rel="noopener noreferrer" className="btn btn-sm">
                    {t("calendar.addOutlook")}
                  </a>
                  <a href={f.google} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost">
                    {t("calendar.addGoogle")}
                  </a>
                  <a href={f.webcal} className="btn btn-sm btn-ghost">
                    {t("calendar.addApple")}
                  </a>
                </div>
                <CopyField
                  value={f.https}
                  label={t("calendar.copyLabel")}
                  copyLabel={t("calendar.copy")}
                  copiedLabel={t("calendar.copied")}
                />
              </div>
            </section>
          ))}

          <p className="cal-private">{t("calendar.private")}</p>

          <section className="card">
            <div className="card-h">
              <h2>{t("calendar.reset.title")}</h2>
            </div>
            <div className="card-body cal-body">
              <p className="cal-help">{t("calendar.reset.help")}</p>
              <form action={resetCalendarLinksAction}>
                <button type="submit" className="btn btn-sm btn-ghost">
                  {t("calendar.reset.button")}
                </button>
              </form>
            </div>
          </section>
        </>
      )}
    </>
  );
}
