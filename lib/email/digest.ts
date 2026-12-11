// The Monday digest email, in the tenant's language. Same traffic-light
// vocabulary as the app ("Restant de 5 zile", "Peste 8 zile"), same plural
// rules, same dates — built from the same translator and helpers, so the
// email can't drift from the screen it links to.

import type { Digest } from "@/lib/alerts/digest";
import { DIGEST_LIST_CAP } from "@/lib/alerts/digest";
import type { DigestItem } from "@/lib/data/digest";
import { daysUntil, type Status } from "@/lib/domain/status";
import { createTranslator } from "@/lib/i18n";
import { formatDataDate } from "@/lib/i18n/dates";
import { plural } from "@/lib/i18n/plural";
import { statusChipLabel } from "@/components/app/StatusChip";
import { EMAIL_COLORS, SITE_URL, button, emailLayout, escapeHtml } from "./layout";

type Translate = ReturnType<typeof createTranslator>;

export function digestUnsubscribeUrl(token: string, locale: string): string {
  return `${SITE_URL}/digest/unsubscribe?token=${encodeURIComponent(token)}&lang=${locale}`;
}

function chip(status: Status, label: string): string {
  const [bg, fg] =
    status === "overdue"
      ? [EMAIL_COLORS.overdueBg, EMAIL_COLORS.overdueInk]
      : [EMAIL_COLORS.soonBg, EMAIL_COLORS.soonInk];
  return `<span style="display:inline-block;background:${bg};color:${fg};font-size:12px;font-weight:600;padding:3px 9px;border-radius:20px;white-space:nowrap">${escapeHtml(label)}</span>`;
}

function itemRow(item: DigestItem, digest: Digest, now: Date, t: Translate): string {
  const days = daysUntil(item.validUntil, now);
  const status: Status = days < 0 ? "overdue" : "soon";
  const meta = [...new Set([item.subjectLabel, item.siteName].filter(Boolean))].join(" · ");
  const link = `${SITE_URL}/dashboard/obligations/${item.id}`;
  return `<tr>
<td style="padding:10px 0;border-bottom:1px solid ${EMAIL_COLORS.line};vertical-align:top">
<a href="${escapeHtml(link)}" style="color:${EMAIL_COLORS.ink};font-weight:600;text-decoration:none">${escapeHtml(item.title)}</a>
${meta ? `<div style="font-size:12.5px;color:${EMAIL_COLORS.muted}">${escapeHtml(meta)}</div>` : ""}
</td>
<td style="padding:10px 0 10px 12px;border-bottom:1px solid ${EMAIL_COLORS.line};text-align:right;vertical-align:top;white-space:nowrap">
<div style="font-family:'IBM Plex Mono',monospace;font-size:13px">${escapeHtml(formatDataDate(item.validUntil, digest.locale))}</div>
<div style="margin-top:4px">${chip(status, statusChipLabel(status, days, digest.locale, t))}</div>
</td>
</tr>`;
}

function section(title: string, help: string | null, items: DigestItem[], digest: Digest, now: Date, t: Translate): string {
  if (items.length === 0) return "";
  const shown = items.slice(0, DIGEST_LIST_CAP);
  const more = items.length - shown.length;
  return `<h3 style="margin:22px 0 4px;font-size:15px">${escapeHtml(title)} <span style="font-family:'IBM Plex Mono',monospace;font-weight:400;color:${EMAIL_COLORS.muted}">${items.length}</span></h3>
${help ? `<p style="margin:0 0 4px;font-size:13px;color:${EMAIL_COLORS.muted}">${escapeHtml(help)}</p>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
${shown.map((i) => itemRow(i, digest, now, t)).join("\n")}
</table>
${more > 0 ? `<p style="margin:8px 0 0;font-size:13px;color:${EMAIL_COLORS.muted}">${escapeHtml(t("email.digest.more", { count: more }))}</p>` : ""}`;
}

export function digestEmail(
  digest: Digest,
  now: Date,
  unsubscribeUrl: string
): { subject: string; html: string } {
  const t = createTranslator(digest.locale);
  const period = plural(t, digest.locale, "count.days", digest.expiringSoonDays);
  const greetingName = digest.name ?? digest.email;

  const subject = t("email.digest.subject", { tenant: digest.tenantName });
  const body = `
<p style="margin:0 0 6px;font-size:18px;font-weight:700">${escapeHtml(t("email.digest.greeting", { name: greetingName }))}</p>
<p style="margin:0">${escapeHtml(t("email.digest.intro", { tenant: digest.tenantName, period }))}</p>
${section(t("email.digest.section.overdue"), null, digest.overdue, digest, now, t)}
${section(t("email.digest.section.soon"), null, digest.soon, digest, now, t)}
${section(t("email.digest.section.unassigned"), t("email.digest.unassignedHelp"), digest.unassigned, digest, now, t)}
<p style="margin:24px 0 0">${button(`${SITE_URL}/dashboard/register?mine=1&status=action`, t("email.digest.cta"))}</p>`;

  const footer = `${escapeHtml(t("email.digest.footer"))} <a href="${escapeHtml(unsubscribeUrl)}" style="color:${EMAIL_COLORS.muted}">${escapeHtml(t("email.digest.unsubscribe"))}</a>`;

  return { subject, html: emailLayout(digest.locale, body, footer) };
}
