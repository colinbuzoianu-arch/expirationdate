import { resolveTenant } from "@/lib/auth/ctx";
import { readCalendarNonce } from "@/lib/calendar/prefs";
import { verifyCalendarToken } from "@/lib/calendar/token";
import { buildFeed } from "@/lib/calendar/feed";
import { listObligations } from "@/lib/data/obligations";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://getexpirationdate.com";

function notFound() {
  // One answer for every failure — bad signature, reset link, removed
  // member — so the endpoint never confirms which part of a guess was right.
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
}

/**
 * The subscribed calendar feed. No session: calendar apps poll this on
 * their own. The signed token says who and which tenant; the nonce check
 * makes "Reset link" effective; resolveTenant re-checks the membership on
 * every poll, so someone removed from the team stops receiving the feed the
 * next time their calendar refreshes.
 */
export async function GET(_request: Request, { params }: { params: { token: string } }) {
  const payload = verifyCalendarToken(params.token);
  if (!payload) return notFound();

  let nonce: string | null;
  try {
    nonce = await readCalendarNonce(payload.userId);
  } catch (err) {
    console.error("Calendar feed: reading the link nonce failed:", err);
    return new Response("Temporarily unavailable", { status: 503, headers: { "Retry-After": "3600" } });
  }
  if (!nonce || nonce !== payload.nonce) return notFound();

  const resolved = await resolveTenant(payload.userId, payload.tenantId);
  if (!resolved || resolved.tenantId !== payload.tenantId) return notFound();
  const { ctx } = resolved;

  const rows = await listObligations(
    ctx,
    payload.scope === "mine" ? { ownerId: payload.userId } : {}
  );

  const body = buildFeed({
    locale: ctx.locale,
    tenantName: ctx.tenantName,
    scope: payload.scope,
    siteUrl: SITE_URL,
    now: new Date(),
    obligations: rows.map((o) => ({
      id: o.id,
      title: o.title,
      type: o.type,
      subjectLabel: o.subjectLabel,
      validUntil: o.validUntil,
      siteName: o.site?.name ?? o.area ?? null,
      ownerLabel: o.owner?.name ?? o.owner?.email ?? null,
    })),
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="ged.ics"',
      "Cache-Control": "private, max-age=900",
    },
  });
}
