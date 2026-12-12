// Which webhook addresses GED will post to. The server makes the request, so
// an arbitrary URL would let an admin aim it at anything (an internal
// address, a metadata endpoint): only HTTPS on the providers' own hosts is
// accepted, on the default port, and redirects are never followed (post.ts).

export type ChannelKind = "teams" | "slack";

const HOSTS: Record<ChannelKind, RegExp[]> = {
  // Teams Workflows ("When a Teams webhook request is received") give a Power
  // Automate / Logic Apps URL; the retired Office 365 connectors used
  // *.webhook.office.com, still accepted while tenants migrate.
  teams: [/\.logic\.azure\.com$/i, /\.powerplatform\.com$/i, /\.webhook\.office\.com$/i],
  slack: [/^hooks\.slack\.com$/i],
};

/** The normalised URL, or null when it isn't a webhook address of that provider. */
export function parseWebhookUrl(kind: ChannelKind, raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  if (url.port && url.port !== "443") return null;
  if (!HOSTS[kind].some((re) => re.test(url.hostname))) return null;
  if (kind === "slack" && !url.pathname.startsWith("/services/")) return null;
  if (kind === "teams" && url.pathname.length < 2) return null;
  url.port = "";
  return url.toString();
}

/** What the settings page shows for a saved URL: enough to recognise it, never enough to use it. */
export function webhookHint(url: string): string {
  const u = new URL(url);
  const tail = u.pathname.replace(/\/+$/, "").slice(-6);
  return `${u.hostname} … ${tail}`;
}
