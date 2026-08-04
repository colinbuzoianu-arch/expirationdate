// Every date in the app renders through here: ISO, UTC, mono. No
// locale-formatted dates anywhere — an EHS manager reading a compliance date
// should never have to wonder whether it's month-first.

export function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function formatDateTime(d: Date): string {
  return `${formatDate(d)} ${d.toISOString().slice(11, 16)}`;
}
