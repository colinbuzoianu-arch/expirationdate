// Teams / Slack channel settings. Stored as audit rows ("channels.updated"),
// newest wins — like the compliance snapshots, this needs no migration, and
// "who connected the safety channel, and when" belongs in the audit trail
// anyway. The webhook URLs are a credential, so the rows hold them sealed
// (lib/channels/crypto.ts) next to a harmless hint for the settings page.

import { db } from "@/lib/db";
import type { Ctx } from "@/lib/auth/ctx";
import { can } from "@/lib/auth/rbac";
import { localeForCountry } from "@/lib/i18n/detect";
import type { Locale } from "@/lib/i18n";
import { openSecret, sealSecret } from "@/lib/channels/crypto";
import { webhookHint, type ChannelKind } from "@/lib/channels/url";
import { daysUntil } from "@/lib/domain/status";
import { mutate } from "./index";

export const CHANNELS_ACTION = "channels.updated";
const CHANNELS_ENTITY = "TenantChannels";
const KINDS: ChannelKind[] = ["teams", "slack"];

interface StoredChannel {
  sealed: string;
  hint: string;
}
type Stored = Partial<Record<ChannelKind, StoredChannel | null>>;

function secret(): string | null {
  return process.env.CRON_SECRET || null;
}

function asStored(after: unknown): Stored {
  const out: Stored = {};
  if (!after || typeof after !== "object") return out;
  for (const k of KINDS) {
    const v = (after as Record<string, unknown>)[k];
    if (v && typeof v === "object" && typeof (v as StoredChannel).sealed === "string" && typeof (v as StoredChannel).hint === "string") {
      out[k] = { sealed: (v as StoredChannel).sealed, hint: (v as StoredChannel).hint };
    }
  }
  return out;
}

async function latestStored(tenantId: string): Promise<Stored> {
  const row = await db.auditLog.findFirst({
    where: { tenantId, action: CHANNELS_ACTION },
    orderBy: { createdAt: "desc" },
    select: { after: true },
  });
  return asStored(row?.after);
}

export interface ChannelState {
  /** False when the server has no CRON_SECRET to encrypt with. */
  available: boolean;
  teams: { hint: string; readable: boolean } | null;
  slack: { hint: string; readable: boolean } | null;
}

/** For the settings page: hints only, never the URLs. */
export async function getChannelState(ctx: Ctx): Promise<ChannelState> {
  can(ctx, "tenant.settings");
  const key = secret();
  const stored = await latestStored(ctx.tenantId);
  const view = (k: ChannelKind) => {
    const s = stored[k];
    return s ? { hint: s.hint, readable: Boolean(key && openSecret(s.sealed, key)) } : null;
  };
  return { available: Boolean(key), teams: view("teams"), slack: view("slack") };
}

/** Connects (url) or disconnects (null) one channel. ADMIN, like the other settings. */
export async function saveChannel(ctx: Ctx, kind: ChannelKind, url: string | null): Promise<void> {
  const key = secret();
  if (!key) throw new Error("CRON_SECRET is not configured");
  const before = await latestStored(ctx.tenantId);
  const next: Stored = { ...before, [kind]: url ? { sealed: sealSecret(url, key), hint: webhookHint(url) } : null };
  await mutate(
    ctx,
    "tenant.settings",
    async () => next,
    () => ({
      action: CHANNELS_ACTION,
      entity: CHANNELS_ENTITY,
      entityId: ctx.tenantId,
      before: { teams: before.teams?.hint ?? null, slack: before.slack?.hint ?? null },
      after: next,
    })
  );
}

/** The decrypted URL of one channel, for the test message. */
export async function getChannelUrl(ctx: Ctx, kind: ChannelKind): Promise<string | null> {
  can(ctx, "tenant.settings");
  const key = secret();
  const s = (await latestStored(ctx.tenantId))[kind];
  return key && s ? openSecret(s.sealed, key) : null;
}

/** What the test message lists: everything overdue or due within 60 days, right now. */
export async function listAttentionItems(ctx: Ctx, now: Date = new Date()) {
  const horizon = new Date(now.getTime() + 60 * 86_400_000);
  const rows = await db.obligation.findMany({
    where: { tenantId: ctx.tenantId, validUntil: { lte: horizon } },
    orderBy: { validUntil: "asc" },
    select: { id: true, title: true, validUntil: true },
    take: 200,
  });
  return rows.map((r) => ({ id: r.id, title: r.title, validUntil: r.validUntil, daysUntilExpiry: daysUntil(r.validUntil, now) }));
}

export interface ChannelTenant {
  tenantId: string;
  name: string;
  locale: Locale;
  urls: Partial<Record<ChannelKind, string>>;
}

/**
 * Ctx-less, for the nightly alert run only (it spans every tenant): each
 * tenant's connected channels, decrypted, with the language its messages use.
 */
export async function loadChannelTenants(tenantIds: string[]): Promise<ChannelTenant[]> {
  const key = secret();
  if (!key || tenantIds.length === 0) return [];
  const [tenants, rows] = await Promise.all([
    db.tenant.findMany({ where: { id: { in: tenantIds }, isDemo: false }, select: { id: true, name: true, market: true } }),
    db.auditLog.findMany({
      where: { tenantId: { in: tenantIds }, action: CHANNELS_ACTION },
      orderBy: { createdAt: "desc" },
      distinct: ["tenantId"],
      select: { tenantId: true, after: true },
    }),
  ]);
  const byTenant = new Map(rows.map((r) => [r.tenantId, asStored(r.after)]));
  return tenants.flatMap((t) => {
    const stored = byTenant.get(t.id);
    if (!stored) return [];
    const urls: Partial<Record<ChannelKind, string>> = {};
    for (const k of KINDS) {
      const s = stored[k];
      const url = s ? openSecret(s.sealed, key) : null;
      if (url) urls[k] = url;
    }
    return Object.keys(urls).length ? [{ tenantId: t.id, name: t.name, locale: localeForCountry(t.market), urls }] : [];
  });
}
