import { describe, expect, it, vi } from "vitest";
import { parseWebhookUrl, webhookHint } from "@/lib/channels/url";
import { openSecret, sealSecret } from "@/lib/channels/crypto";
import { buildChannelDigest, groupOf, slackPayload, teamsPayload } from "@/lib/channels/message";
// The nightly-run module loads the data layer by default; the tests inject their own.
vi.mock("@/lib/data/channels", () => ({ loadChannelTenants: vi.fn() }));
const { postChannelDigests } = await import("@/lib/alerts/channels");

const TEAMS = "https://prod-42.westeurope.logic.azure.com:443/workflows/abc123/triggers/manual/paths/invoke?api-version=2016-06-01&sig=XyZ";
const SLACK = "https://hooks.slack.com/services/T000/B000/XXXXXXXX";

describe("webhook addresses", () => {
  it("accept the providers' own HTTPS hosts", () => {
    expect(parseWebhookUrl("teams", TEAMS)).toBe(TEAMS.replace(":443", ""));
    expect(parseWebhookUrl("teams", "https://default1a2b.c3.environment.api.powerplatform.com/powerautomate/automations/direct/workflows/x")).not.toBeNull();
    expect(parseWebhookUrl("teams", "https://contoso.webhook.office.com/webhookb2/x")).not.toBeNull();
    expect(parseWebhookUrl("slack", `  ${SLACK}  `)).toBe(SLACK);
  });

  it("refuse everything else, including lookalikes and internal targets", () => {
    for (const bad of [
      "http://hooks.slack.com/services/T/B/X",
      "https://hooks.slack.com.evil.com/services/T/B/X",
      "https://evil.com/hooks.slack.com/services/T/B/X",
      "https://user:pw@hooks.slack.com/services/T/B/X",
      "https://hooks.slack.com:8443/services/T/B/X",
      "https://hooks.slack.com/other",
      "https://169.254.169.254/latest/meta-data",
      "not a url",
    ]) expect(parseWebhookUrl("slack", bad), bad).toBeNull();
    for (const bad of ["https://logic.azure.com.evil.com/x", "https://evil-logic.azure.com.attacker.io/x", "https://localhost/x", SLACK]) {
      expect(parseWebhookUrl("teams", bad), bad).toBeNull();
    }
  });

  it("hint shows the host and a few characters, never the secret part", () => {
    const hint = webhookHint(SLACK);
    expect(hint).toBe("hooks.slack.com … XXXXXX");
    expect(webhookHint(parseWebhookUrl("teams", TEAMS)!)).not.toContain("sig=");
  });
});

describe("sealed webhook URLs", () => {
  it("round-trip with the right secret only", () => {
    const sealed = sealSecret(SLACK, "s1");
    expect(sealed).not.toContain("hooks.slack.com");
    expect(openSecret(sealed, "s1")).toBe(SLACK);
    expect(openSecret(sealed, "s2")).toBeNull();
    expect(openSecret(sealed.slice(0, -2) + "AA", "s1")).toBeNull();
    expect(sealSecret(SLACK, "s1")).not.toBe(sealed); // fresh IV each time
  });
});

const day = (s: string) => new Date(`${s}T00:00:00Z`);
const items = [
  { title: "Verificare ISCIR", validUntil: day("2026-12-03"), daysUntilExpiry: -9, url: "https://x/1" },
  { title: "Stingătoare [Hala 1]", validUntil: day("2026-12-18"), daysUntilExpiry: 6, url: "https://x/2" },
  { title: "PRAM", validUntil: day("2027-01-20"), daysUntilExpiry: 39, url: "https://x/3" },
];

describe("the daily message", () => {
  it("groups by urgency, in the company's language", () => {
    expect([groupOf(-1), groupOf(0), groupOf(7), groupOf(8), groupOf(30), groupOf(31)]).toEqual(["overdue", "d7", "d7", "d30", "d30", "d60"]);
    const d = buildChannelDigest({ locale: "ro", tenantName: "Metalica Vest SRL", items, siteUrl: "https://g" });
    expect(d.heading).toBe("Metalica Vest SRL: 3 obligații cer atenție");
    expect(d.groups.map((g) => g.group)).toEqual(["overdue", "d7", "d60"]);
    expect(d.groups[0].lines[0].text).toBe("Verificare ISCIR — expirată din 03.12.2026");
    expect(d.note).toBeNull();
  });

  it("a test with nothing due says the channel is connected", () => {
    const d = buildChannelDigest({ locale: "de", tenantName: "Weber", items: [], siteUrl: "https://g", test: true });
    expect(d.heading).toBe("GED ist mit diesem Kanal verbunden (Weber)");
    expect(d.note).toMatch(/grünen Bereich/);
  });

  it("builds a Teams Adaptive Card and Slack blocks", () => {
    const d = buildChannelDigest({ locale: "en", tenantName: "Acme", items, siteUrl: "https://g" });
    const teams = teamsPayload(d);
    expect(teams.type).toBe("message");
    expect(teams.attachments[0].contentType).toBe("application/vnd.microsoft.card.adaptive");
    expect(JSON.stringify(teams)).toContain("[Stingătoare Hala 1 — by 18 Dec 2026](https://x/2)");
    const slack = slackPayload(d);
    expect(slack.text).toBe("Acme: 3 obligations need attention");
    expect(JSON.stringify(slack.blocks)).toContain("<https://x/1|Verificare ISCIR — overdue since 03 Dec 2026>");
  });
});

describe("posting after the nightly emails", () => {
  it("posts once per company per channel, each obligation once, and counts failures", async () => {
    const post = vi.fn(async (kind: string, _url: string, _digest: unknown) => (kind === "slack" ? { ok: false as const, status: 404 } : { ok: true as const }));
    const load = vi.fn(async () => [
      { tenantId: "tA", name: "A", locale: "ro" as const, urls: { teams: TEAMS, slack: SLACK } },
    ]);
    const sent = [
      { tenantId: "tA", obligationId: "o1", title: "X", validUntil: day("2026-12-20"), daysUntilExpiry: 8 },
      { tenantId: "tA", obligationId: "o1", title: "X", validUntil: day("2026-12-20"), daysUntilExpiry: 8 },
      { tenantId: "tB", obligationId: "o2", title: "Y", validUntil: day("2026-12-20"), daysUntilExpiry: 8 },
    ];
    const summary = await postChannelDigests(sent, { load, post }, "https://g");
    expect(load).toHaveBeenCalledWith(["tA", "tB"]);
    expect(summary).toEqual({ posted: 1, failed: 1 });
    const digest = post.mock.calls[0][2] as unknown as ReturnType<typeof buildChannelDigest>;
    expect(digest.groups.flatMap((g) => g.lines)).toHaveLength(1);
    expect(digest.groups[0].lines[0].url).toBe("https://g/dashboard/obligations/o1");
  });

  it("does nothing when no alert was sent", async () => {
    const load = vi.fn();
    expect(await postChannelDigests([], { load, post: vi.fn() })).toEqual({ posted: 0, failed: 0 });
    expect(load).not.toHaveBeenCalled();
  });
});
