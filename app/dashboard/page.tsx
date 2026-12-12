// "Azi" — the screen an EHS manager opens in the morning. One glance has to
// answer "what needs me today?", so: the compliance ring and one sentence,
// then the queue of things that have lapsed or are about to, then the next
// quarter and what has been happening.
//
// All the wording lives in components/app/TodayScreen.tsx, shared with the
// three sandboxes; this file is only the Prisma side of it.

import Link from "next/link";
import { RefreshCw, Upload } from "lucide-react";
import { renewObligationAction } from "@/app/dashboard/actions";
import { findCatalogueEntry } from "@/lib/catalogue";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import {
  countByStatus,
  listHorizonDates,
  listNeedsAction,
} from "@/lib/data/obligations";
import { listRecentActivity, type ActivityEntry } from "@/lib/data/activity";
import { listScoreSnapshots } from "@/lib/data/snapshots";
import { pickBaseline } from "@/lib/domain/trend";
import {
  fromCounts,
  horizonWeeks,
  needsAction,
  HORIZON_WEEKS,
  type ObligationRow,
} from "@/lib/domain/today";
import { createTranslator } from "@/lib/i18n";
import { formatHeaderDate, greetingKey, relativeStamp } from "@/lib/i18n/dates";
import { PageHeader } from "@/components/app/PageHeader";
import { TodayScreen } from "@/components/app/TodayScreen";
import { actionRowVM } from "@/components/app/vm";
import type { ActivityItemVM } from "@/components/app/ActivityFeed";
import type { ActionRowVM } from "@/components/app/NeedsAction";

export const dynamic = "force-dynamic";

const ACTION_ROWS = 5;

type PrismaObligation = Awaited<ReturnType<typeof listNeedsAction>>[number];

function toRow(o: PrismaObligation): ObligationRow {
  return {
    id: o.id,
    title: o.title,
    type: o.type,
    subjectLabel: o.subjectLabel,
    area: o.area,
    siteName: o.site?.name ?? null,
    ownerLabel: o.owner?.name ?? o.owner?.email ?? null,
    legalBasis: o.catalogueId ? findCatalogueEntry(o.catalogueId)?.legalBasis ?? null : null,
    validFrom: o.validFrom,
    validUntil: o.validUntil,
    recurrence: o.recurrence,
    evidenceCount: o._count.evidence,
  };
}

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  const now = new Date();

  const [counts, actionRows, horizonRows, activity, snapshots] = await Promise.all([
    countByStatus(ctx),
    listNeedsAction(ctx, ACTION_ROWS),
    listHorizonDates(ctx, HORIZON_WEEKS),
    listRecentActivity(ctx, ACTION_ROWS),
    listScoreSnapshots(ctx, now),
  ]);

  const statusCounts = fromCounts(counts);
  const canCreate = hasPermission(ctx, "obligation.create");
  const canUpdate = hasPermission(ctx, "obligation.update");
  const added = typeof searchParams.added === "string" ? searchParams.added : undefined;

  const items = needsAction(actionRows.map(toRow), now, ctx.expiringSoonDays).map((item) =>
    actionRowVM(item, {
      locale: ctx.locale,
      t,
      hrefFor: (id) => `/dashboard/obligations/${id}`,
      unassignedLabel: t("form.labelNoOwner"),
    })
  );

  const activityItems: ActivityItemVM[] = activity.map((entry: ActivityEntry) => ({
    id: entry.id,
    icon: entry.kind,
    text: t(`activity.${entry.kind}`, { title: entry.subject ?? t("nav.register") }),
    at: relativeStamp(entry.at, now, ctx.locale, t),
  }));

  return (
    <>
      {added && <p className="alert-info">{t("setup.successBanner", { count: added })}</p>}

      <PageHeader
        dateLine={formatHeaderDate(now, ctx.locale)}
        title={t(greetingKey(now))}
        searchAction="/dashboard/register"
        searchPlaceholder={t("search.placeholder")}
        actions={
          <>
            {hasPermission(ctx, "audit.export") && (
              <Link href="/dashboard/inspection" className="btn btn-sm btn-ghost">
                {t("inspection.title")}
              </Link>
            )}
            {canCreate && (
              <Link href="/dashboard/setup" className="btn btn-sm btn-ghost">
                {ctx.isDemo ? t("nav.setupDemo") : t("setup.title")}
              </Link>
            )}
            {canCreate && (
              <Link href="/dashboard/new" className="btn btn-sm">
                {t("nav.newObligation")}
              </Link>
            )}
          </>
        }
      />

      <TodayScreen
        locale={ctx.locale}
        t={t}
        now={now}
        counts={statusCounts}
        expiringSoonDays={ctx.expiringSoonDays}
        alertsEnabled={ctx.alertsEnabled && !ctx.isDemo}
        hrefs={{
          valid: "/dashboard/register?status=valid",
          soon: "/dashboard/register?status=soon",
          overdue: "/dashboard/register?status=overdue",
          needsAction: "/dashboard/register?status=action",
        }}
        actionItems={items}
        actionTotal={statusCounts.overdue + statusCounts.soon}
        horizon={horizonWeeks(horizonRows, now, ctx.expiringSoonDays)}
        activity={activityItems}
        trend={pickBaseline(snapshots, now)}
        renderActions={
          canUpdate
            ? (row: ActionRowVM) => (
                <>
                  {row.recurring ? (
                    <form action={renewObligationAction.bind(null, row.id)}>
                      <input type="hidden" name="returnTo" value="/dashboard" />
                      <button
                        type="submit"
                        className={`btn btn-sm${row.status === "overdue" ? "" : " btn-ghost"}`}
                      >
                        <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
                        {t("detail.renew")}
                      </button>
                    </form>
                  ) : (
                    <Link href={row.href} className="btn btn-sm btn-ghost">
                      <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
                      {t("detail.renew")}
                    </Link>
                  )}
                  <Link
                    href={`${row.href}#evidence`}
                    className="btn-icon"
                    aria-label={t("detail.evidenceUploadButton")}
                    title={t("detail.evidenceUploadButton")}
                  >
                    <Upload size={16} strokeWidth={1.8} aria-hidden="true" />
                  </Link>
                </>
              )
            : undefined
        }
      />
    </>
  );
}
