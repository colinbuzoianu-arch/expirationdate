// The Monday digest: "here is your week" for every person who owns something
// that is overdue or coming up, in their company's language. It rides on the
// existing daily alerts cron (no extra Vercel cron — see vercel.json) and
// only does anything on Mondays, Romanian time, unless forced.
//
// Who gets what:
//   - every member who owns at least one overdue or expiring-soon obligation
//     gets those, split into "overdue" and "coming up";
//   - admins additionally get the obligations that have no owner at all,
//     because nobody else is going to be reminded about them;
//   - nobody gets an empty email, and nobody gets two in the same week.

import { daysUntil } from "@/lib/domain/status";
import type { DigestItem, DigestTenant } from "@/lib/data/digest";
import type { Locale } from "@/lib/i18n";

export const DIGEST_TIME_ZONE = "Europe/Bucharest";
/** Each list in the email stops here and says "+ N more". */
export const DIGEST_LIST_CAP = 10;

export interface Digest {
  tenantId: string;
  tenantName: string;
  locale: Locale;
  expiringSoonDays: number;
  userId: string;
  email: string;
  name: string | null;
  overdue: DigestItem[];
  soon: DigestItem[];
  unassigned: DigestItem[];
}

function zonedYmd(now: Date): { y: number; m: number; d: number; weekday: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: DIGEST_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { y: Number(get("year")), m: Number(get("month")), d: Number(get("day")), weekday: get("weekday") };
}

/** Monday in Romania — the cron runs at 07:00 UTC, i.e. 09:00 (or 10:00 in summer) there. */
export function isDigestDay(now: Date): boolean {
  return zonedYmd(now).weekday === "Mon";
}

/** ISO-8601 week of the Romanian calendar date, e.g. "2026-W51" — the dedup key. */
export function isoWeekKey(now: Date): string {
  const { y, m, d } = zonedYmd(now);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayNum = date.getUTCDay() || 7; // Mon=1 … Sun=7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum); // the Thursday of this week decides the year
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** Pure: who gets which items. Everything with side effects is in sendWeeklyDigests. */
export function buildDigests(tenants: DigestTenant[], now: Date): Digest[] {
  const digests: Digest[] = [];

  for (const tenant of tenants) {
    const unassigned = tenant.items.filter((i) => i.ownerId === null);

    for (const member of tenant.members) {
      const own = tenant.items.filter((i) => i.ownerId === member.userId);
      const overdue = own.filter((i) => daysUntil(i.validUntil, now) < 0);
      const soon = own.filter((i) => daysUntil(i.validUntil, now) >= 0);
      const theirUnassigned = member.role === "ADMIN" ? unassigned : [];

      if (overdue.length === 0 && soon.length === 0 && theirUnassigned.length === 0) continue;

      digests.push({
        tenantId: tenant.id,
        tenantName: tenant.name,
        locale: tenant.locale,
        expiringSoonDays: tenant.expiringSoonDays,
        userId: member.userId,
        email: member.email,
        name: member.name,
        overdue,
        soon,
        unassigned: theirUnassigned,
      });
    }
  }

  return digests;
}

export interface DigestRunSummary {
  ran: boolean;
  week: string;
  sent: number;
  skippedOptOut: number;
  skippedAlreadySent: number;
  errors: number;
}

/** The I/O a digest run needs — injected so the run itself can be tested without SMTP or a database. */
export interface DigestDeps {
  loadTenants: (now: Date) => Promise<DigestTenant[]>;
  wasSent: (tenantId: string, userId: string, week: string) => Promise<boolean>;
  isOptedOut: (userId: string) => Promise<boolean>;
  send: (digest: Digest) => Promise<void>;
  record: (digest: Digest, week: string) => Promise<void>;
}

/**
 * Sequential, like the alert run: respects SMTP rate limits, and one bad
 * address never blocks anyone else's digest. An opt-out that can't be read
 * (auth API down) counts as an error and skips that person — better to miss
 * one Monday than to email someone who asked us to stop.
 */
export async function sendWeeklyDigests(
  now: Date,
  deps: DigestDeps,
  opts: { force?: boolean } = {}
): Promise<DigestRunSummary> {
  const week = isoWeekKey(now);
  const summary: DigestRunSummary = {
    ran: false,
    week,
    sent: 0,
    skippedOptOut: 0,
    skippedAlreadySent: 0,
    errors: 0,
  };
  if (!opts.force && !isDigestDay(now)) return summary;
  summary.ran = true;

  const digests = buildDigests(await deps.loadTenants(now), now);

  for (const digest of digests) {
    try {
      if (await deps.wasSent(digest.tenantId, digest.userId, week)) {
        summary.skippedAlreadySent += 1;
        continue;
      }
      if (await deps.isOptedOut(digest.userId)) {
        summary.skippedOptOut += 1;
        continue;
      }
      await deps.send(digest);
      await deps.record(digest, week);
      summary.sent += 1;
    } catch (err) {
      console.error(`Weekly digest failed for user ${digest.userId} in tenant ${digest.tenantId}:`, err);
      summary.errors += 1;
    }
  }

  return summary;
}
