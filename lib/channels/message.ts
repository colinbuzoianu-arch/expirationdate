// The daily channel message: the alerts GED just emailed, gathered into one
// post per company, grouped by urgency. Pure, so the same function feeds the
// real post, the test message and the preview on the settings page (and the
// sandbox's).

import { createTranslator, type Locale } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";
import { formatDataDate } from "@/lib/i18n/dates";

export type ChannelGroup = "overdue" | "d7" | "d30" | "d60";

export interface ChannelItem {
  title: string;
  validUntil: Date;
  daysUntilExpiry: number;
  url: string;
}

export interface ChannelDigest {
  heading: string;
  groups: { group: ChannelGroup; label: string; lines: { text: string; url: string }[]; more: string | null }[];
  /** Shown when there is nothing to list (only ever in a test post). */
  note: string | null;
  openLabel: string;
  openUrl: string;
  footer: string;
  /** Plain text: notification previews, Slack's fallback, and the Teams card summary. */
  summary: string;
}

const MAX_LINES = 10;

export function groupOf(daysUntilExpiry: number): ChannelGroup {
  if (daysUntilExpiry < 0) return "overdue";
  if (daysUntilExpiry <= 7) return "d7";
  if (daysUntilExpiry <= 30) return "d30";
  return "d60";
}

export function buildChannelDigest(input: {
  locale: Locale;
  tenantName: string;
  items: ChannelItem[];
  siteUrl: string;
  /** A test post says so in its heading. */
  test?: boolean;
}): ChannelDigest {
  const { locale } = input;
  const t = createTranslator(locale);
  const order: ChannelGroup[] = ["overdue", "d7", "d30", "d60"];
  const sorted = [...input.items].sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

  const groups = order
    .map((group) => {
      const inGroup = sorted.filter((i) => groupOf(i.daysUntilExpiry) === group);
      return {
        group,
        label: t(`channels.msg.group.${group}`),
        lines: inGroup.slice(0, MAX_LINES).map((i) => ({
          text:
            group === "overdue"
              ? t("channels.msg.line.overdue", { title: i.title, date: formatDataDate(i.validUntil, locale) })
              : t("channels.msg.line.due", { title: i.title, date: formatDataDate(i.validUntil, locale) }),
          url: i.url,
        })),
        more: inGroup.length > MAX_LINES ? t("channels.msg.more", { count: inGroup.length - MAX_LINES }) : null,
      };
    })
    .filter((g) => g.lines.length > 0);

  const counted = plural(t, locale, "channels.msg.title", input.items.length).replace("{tenant}", input.tenantName);
  const empty = input.items.length === 0;
  const heading = input.test
    ? empty
      ? t("channels.msg.testConnected", { tenant: input.tenantName })
      : `${t("channels.msg.testPrefix")} · ${counted}`
    : counted;
  return {
    heading,
    groups,
    note: empty ? t("channels.msg.allGreen") : null,
    openLabel: t("channels.msg.open"),
    openUrl: `${input.siteUrl}/dashboard`,
    footer: t("channels.msg.footer"),
    summary: heading,
  };
}

/** Microsoft Teams (Workflows webhook): an Adaptive Card wrapped in a message. */
export function teamsPayload(d: ChannelDigest) {
  const color: Record<ChannelGroup, string> = { overdue: "Attention", d7: "Warning", d30: "Default", d60: "Default" };
  const body: unknown[] = [
    { type: "TextBlock", text: d.heading, weight: "Bolder", size: "Medium", wrap: true },
  ];
  if (d.note) body.push({ type: "TextBlock", text: d.note, wrap: true, color: "Good" });
  for (const g of d.groups) {
    body.push({ type: "TextBlock", text: g.label, weight: "Bolder", color: color[g.group], spacing: "Medium", wrap: true });
    body.push({
      type: "TextBlock",
      // Markdown links render in Teams; buttons may not in every Workflows
      // setup, so each line links on its own.
      text: g.lines.map((l) => `- [${l.text.replace(/[[\]]/g, "")}](${l.url})`).join("\n") + (g.more ? `\n\n${g.more}` : ""),
      wrap: true,
      spacing: "Small",
    });
  }
  body.push({ type: "TextBlock", text: `[${d.openLabel}](${d.openUrl}) · ${d.footer}`, size: "Small", isSubtle: true, spacing: "Medium", wrap: true });
  return {
    type: "message",
    summary: d.summary,
    attachments: [
      {
        contentType: "application/vnd.microsoft.card.adaptive",
        contentUrl: null,
        content: {
          $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
          type: "AdaptiveCard",
          version: "1.4",
          body,
          actions: [{ type: "Action.OpenUrl", title: d.openLabel, url: d.openUrl }],
        },
      },
    ],
  };
}

function slackEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Slack (incoming webhook): Block Kit, with plain text for notifications. */
export function slackPayload(d: ChannelDigest) {
  const blocks: unknown[] = [{ type: "header", text: { type: "plain_text", text: d.heading.slice(0, 150), emoji: false } }];
  if (d.note) blocks.push({ type: "section", text: { type: "mrkdwn", text: slackEscape(d.note) } });
  for (const g of d.groups) {
    const lines = g.lines.map((l) => `• <${l.url}|${slackEscape(l.text).replace(/\|/g, "/")}>`).join("\n");
    blocks.push({
      type: "section",
      text: { type: "mrkdwn", text: `*${slackEscape(g.label)}*\n${lines}${g.more ? `\n_${slackEscape(g.more)}_` : ""}`.slice(0, 2900) },
    });
  }
  blocks.push({
    type: "actions",
    elements: [{ type: "button", text: { type: "plain_text", text: d.openLabel }, url: d.openUrl, style: "primary" }],
  });
  blocks.push({ type: "context", elements: [{ type: "mrkdwn", text: slackEscape(d.footer) }] });
  return { text: d.summary, blocks };
}
