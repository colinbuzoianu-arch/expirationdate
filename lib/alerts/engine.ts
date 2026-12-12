import { findAlertCandidates, recordAlertSent, type AlertCandidate } from "@/lib/data/alerts";
import { findCatalogueEntry } from "@/lib/catalogue";
import { sendEmail } from "@/lib/email/send";
import { reminderEmail, overdueEmail, overdueRepeatEmail } from "@/lib/email/templates";
import { postChannelDigests, type ChannelRunSummary } from "./channels";

export { findAlertCandidates, type AlertCandidate };

export interface AlertRunSummary {
  sent: number;
  skipped: number;
  errors: number;
  channels: ChannelRunSummary | { error: true };
}

/** Owner email first, tenant fallback second, else no recipient — never a null address. */
export function resolveRecipient(candidate: Pick<AlertCandidate, "ownerEmail" | "fallbackEmail">): string | null {
  return candidate.ownerEmail ?? candidate.fallbackEmail ?? null;
}

function buildEmail(candidate: AlertCandidate): { subject: string; html: string } {
  const legalBasis = candidate.catalogueId ? findCatalogueEntry(candidate.catalogueId)?.legalBasis ?? null : null;
  const base = {
    obligationId: candidate.obligationId,
    title: candidate.title,
    validUntil: candidate.validUntil,
    legalBasis,
    daysUntilExpiry: candidate.daysUntilExpiry,
  };

  switch (candidate.alertType) {
    case "reminder_60":
    case "reminder_30":
    case "reminder_7":
      return reminderEmail(base);
    case "overdue":
      return overdueEmail(base);
    case "overdue_repeat":
      return overdueRepeatEmail({ ...base, daysOverdue: -candidate.daysUntilExpiry });
  }
}

/**
 * The nightly run. Sequential sends, not Promise.all — respects the SMTP
 * server's rate limits. A failed send is logged and counted, never aborts
 * the batch: one bad address must not block everyone else's reminder.
 */
export async function sendDueAlerts(now: Date): Promise<AlertRunSummary> {
  const candidates = await findAlertCandidates(now);

  let sent = 0;
  let skipped = 0;
  let errors = 0;
  const sentCandidates: AlertCandidate[] = [];

  for (const candidate of candidates) {
    const to = resolveRecipient(candidate);
    if (!to) {
      console.warn(
        `Alert skipped — no recipient for obligation ${candidate.obligationId} (${candidate.alertType})`
      );
      skipped += 1;
      continue;
    }

    try {
      const { subject, html } = buildEmail(candidate);
      const result = await sendEmail(to, subject, html);
      await recordAlertSent(candidate, to, result.messageId ?? null);
      sent += 1;
      sentCandidates.push(candidate);
    } catch (err) {
      console.error(`Alert send failed for obligation ${candidate.obligationId} (${candidate.alertType}):`, err);
      errors += 1;
    }
  }

  // Teams / Slack, after the emails and failure-isolated: a channel that is
  // down or misconfigured must never cost anyone their email.
  let channels: AlertRunSummary["channels"];
  try {
    channels = await postChannelDigests(sentCandidates);
  } catch (err) {
    console.error("Channel posts failed:", err);
    channels = { error: true };
  }

  return { sent, skipped, errors, channels };
}
