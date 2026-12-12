"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { createTranslator } from "@/lib/i18n";
import { getChannelUrl, listAttentionItems, saveChannel } from "@/lib/data/channels";
import { parseWebhookUrl, type ChannelKind } from "@/lib/channels/url";
import { buildChannelDigest } from "@/lib/channels/message";
import { postToChannel } from "@/lib/channels/post";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://getexpirationdate.com";
const BACK = "/dashboard/settings";

function kindOf(formData: FormData): ChannelKind {
  return formData.get("kind") === "slack" ? "slack" : "teams";
}

function done(kind: "notice" | "error", message: string): never {
  revalidatePath(BACK);
  redirect(`${BACK}?${kind}=${encodeURIComponent(message)}#channels`);
}

async function adminCtx() {
  const ctx = await requireCtx();
  if (!hasPermission(ctx, "tenant.settings") || ctx.isDemo) redirect("/dashboard");
  return ctx;
}

export async function connectChannelAction(formData: FormData) {
  const ctx = await adminCtx();
  const t = createTranslator(ctx.locale);
  const kind = kindOf(formData);
  const channel = t(`channels.${kind}.name`);
  if (!process.env.CRON_SECRET) done("error", t("channels.error.unavailable"));
  const url = parseWebhookUrl(kind, String(formData.get("url") ?? ""));
  if (!url) done("error", t(kind === "teams" ? "channels.error.teamsUrl" : "channels.error.slackUrl"));
  await saveChannel(ctx, kind, url);
  done("notice", t("channels.saved", { channel }));
}

export async function disconnectChannelAction(formData: FormData) {
  const ctx = await adminCtx();
  const t = createTranslator(ctx.locale);
  const kind = kindOf(formData);
  await saveChannel(ctx, kind, null);
  done("notice", t("channels.removed", { channel: t(`channels.${kind}.name`) }));
}

export async function testChannelAction(formData: FormData) {
  const ctx = await adminCtx();
  const t = createTranslator(ctx.locale);
  const kind = kindOf(formData);
  const channel = t(`channels.${kind}.name`);
  const url = await getChannelUrl(ctx, kind);
  if (!url) done("error", t("channels.error.notConnected", { channel }));

  const items = await listAttentionItems(ctx);
  const digest = buildChannelDigest({
    locale: ctx.locale,
    tenantName: ctx.tenantName,
    siteUrl: SITE_URL,
    test: true,
    items: items.map((i) => ({ ...i, url: `${SITE_URL}/dashboard/obligations/${i.id}` })),
  });
  const result = await postToChannel(kind, url, digest);
  if (result.ok) done("notice", t("channels.testSent", { channel }));
  done(
    "error",
    result.status === "network"
      ? t("channels.error.network", { channel })
      : t("channels.error.send", { channel, status: String(result.status) })
  );
}
