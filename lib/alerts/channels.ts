// After the nightly emails: one message per company to its Teams / Slack
// channel, listing the alerts that were just sent. Only sent alerts — the
// AlertLog dedup that stops an email repeating stops the post repeating too.

import type { AlertCandidate } from "@/lib/data/alerts";
import { loadChannelTenants, type ChannelTenant } from "@/lib/data/channels";
import { buildChannelDigest } from "@/lib/channels/message";
import { postToChannel, type PostResult } from "@/lib/channels/post";
import type { ChannelKind } from "@/lib/channels/url";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://getexpirationdate.com";

export interface ChannelRunSummary {
  posted: number;
  failed: number;
}

export async function postChannelDigests(
  sent: Pick<AlertCandidate, "tenantId" | "obligationId" | "title" | "validUntil" | "daysUntilExpiry">[],
  deps: {
    load: (tenantIds: string[]) => Promise<ChannelTenant[]>;
    post: (kind: ChannelKind, url: string, digest: ReturnType<typeof buildChannelDigest>) => Promise<PostResult>;
  } = { load: loadChannelTenants, post: postToChannel },
  siteUrl: string = SITE_URL
): Promise<ChannelRunSummary> {
  const byTenant = new Map<string, typeof sent>();
  for (const c of sent) byTenant.set(c.tenantId, [...(byTenant.get(c.tenantId) ?? []), c]);
  if (byTenant.size === 0) return { posted: 0, failed: 0 };

  let posted = 0;
  let failed = 0;
  for (const tenant of await deps.load([...byTenant.keys()])) {
    // One obligation can fire once per run; still, list it once.
    const unique = new Map((byTenant.get(tenant.tenantId) ?? []).map((c) => [c.obligationId, c]));
    const digest = buildChannelDigest({
      locale: tenant.locale,
      tenantName: tenant.name,
      siteUrl,
      items: [...unique.values()].map((c) => ({
        title: c.title,
        validUntil: c.validUntil,
        daysUntilExpiry: c.daysUntilExpiry,
        url: `${siteUrl}/dashboard/obligations/${c.obligationId}`,
      })),
    });
    for (const [kind, url] of Object.entries(tenant.urls) as [ChannelKind, string][]) {
      const result = await deps.post(kind, url, digest);
      if (result.ok) posted += 1;
      else {
        failed += 1;
        console.error(`Channel post failed (${kind}, tenant ${tenant.tenantId}):`, result.status);
      }
    }
  }
  return { posted, failed };
}
