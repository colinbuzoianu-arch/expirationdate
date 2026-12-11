"use client";

// The sandbox's "Azi" — the same TodayScreen the product renders, fed from
// the in-memory store instead of Prisma. Renewing happens on the spot
// (nothing to POST to), and a Viewer gets no action buttons, exactly as in
// the app.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { RefreshCw, Upload } from "lucide-react";
import {
  countStatuses,
  horizonWeeks,
  needsAction,
  HORIZON_WEEKS,
} from "@/lib/domain/today";
import { formatHeaderDate, greetingKey, relativeStamp } from "@/lib/i18n/dates";
import { can, useSandbox } from "@/lib/sandbox/store";
import { PageHeader } from "@/components/app/PageHeader";
import { TodayScreen } from "@/components/app/TodayScreen";
import { actionRowVM } from "@/components/app/vm";
import type { ActionRowVM } from "@/components/app/NeedsAction";

const ACTION_ROWS = 5;

export function TodayView() {
  const { state, rows, activity, renewObligation, t, locale, base, href } = useSandbox();
  const router = useRouter();
  const now = new Date();

  const role = state.role;
  const canCreate = can(role, "obligation.create");
  const canUpdate = can(role, "obligation.update");

  const counts = countStatuses(rows, now, state.tenant.expiringSoonDays);
  const queue = needsAction(rows, now, state.tenant.expiringSoonDays);

  const vmOptions = {
    locale,
    t,
    hrefFor: (id: string) => href(`/obligations/${id}`),
    unassignedLabel: t("form.labelNoOwner"),
  };

  const registerHref = (status: string) => `${href("/register")}?status=${status}`;

  return (
    <>
      <PageHeader
        dateLine={formatHeaderDate(now, locale)}
        title={t(greetingKey(now))}
        searchAction={href("/register")}
        searchPlaceholder={t("search.placeholder")}
        actions={
          <>
            {canCreate && (
              <Link href={href("/setup")} className="btn btn-sm btn-ghost">
                {t("setup.title")}
              </Link>
            )}
            {canCreate && (
              <Link href={href("/new")} className="btn btn-sm">
                {t("nav.newObligation")}
              </Link>
            )}
          </>
        }
      />

      <TodayScreen
        locale={locale}
        t={t}
        now={now}
        counts={counts}
        expiringSoonDays={state.tenant.expiringSoonDays}
        alertsEnabled={state.tenant.alertsEnabled}
        hrefs={{
          valid: registerHref("valid"),
          soon: registerHref("soon"),
          overdue: registerHref("overdue"),
          needsAction: registerHref("action"),
        }}
        actionItems={queue.slice(0, ACTION_ROWS).map((item) => actionRowVM(item, vmOptions))}
        actionTotal={queue.length}
        horizon={horizonWeeks(rows, now, state.tenant.expiringSoonDays, HORIZON_WEEKS)}
        // The sandbox has no history; a fictional month-ago score shows what
        // the trend line looks like once a real tenant has a few weeks of it.
        trend={counts.total > 0 ? { fromPercent: Math.max(0, counts.percentValid - 7), daysAgo: 30 } : null}
        activity={activity(ACTION_ROWS).map((entry) => ({
          id: entry.id,
          icon: entry.kind,
          text: entry.text,
          at: relativeStamp(entry.at, now, locale, t),
        }))}
        renderActions={
          canUpdate
            ? (row: ActionRowVM) => (
                <>
                  {row.recurring ? (
                    <button
                      type="button"
                      onClick={() => renewObligation(row.id)}
                      className={`btn btn-sm${row.status === "overdue" ? "" : " btn-ghost"}`}
                    >
                      <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
                      {t("detail.renew")}
                    </button>
                  ) : (
                    <Link href={row.href} className="btn btn-sm btn-ghost">
                      <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
                      {t("detail.renew")}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => router.push(`${row.href}#evidence`)}
                    className="btn-icon"
                    aria-label={t("detail.evidenceUploadButton")}
                    title={t("detail.evidenceUploadButton")}
                  >
                    <Upload size={16} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </>
              )
            : undefined
        }
      />
    </>
  );
}
