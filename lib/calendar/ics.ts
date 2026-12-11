// A minimal RFC 5545 writer for the expiry feed: all-day events, one per
// obligation, on its valid-until date. Pure — no I/O — so the fiddly parts
// (escaping, 75-octet line folding, CRLF) are unit-tested on their own.
//
// The UID is the obligation id, so when an obligation is renewed the
// subscribed calendar moves the same event to the new date instead of
// keeping the old one and adding a second.

export interface IcsEvent {
  uid: string;
  /** The day the obligation expires. Only the UTC calendar date is used. */
  date: Date;
  summary: string;
  description: string;
  url: string;
  /** Days before the date to raise a reminder in clients that honour feed alarms (Apple does; Google ignores them). */
  alarmDaysBefore?: number;
}

export interface IcsCalendar {
  name: string;
  /** How often clients should re-fetch, as an ISO-8601 duration. */
  refresh: string;
  events: IcsEvent[];
  now: Date;
}

/** TEXT escaping per RFC 5545 §3.3.11. */
export function escapeText(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/**
 * Folds a content line at 75 octets (not characters — "ș" is two bytes in
 * UTF-8), continuing with CRLF + one space. Never splits a multi-byte
 * character.
 */
export function foldLine(line: string): string {
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = Buffer.byteLength(ch, "utf8");
    const limit = out.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + size > limit) {
      out.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

function ymd(d: Date): string {
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
}

function stamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function buildIcs(cal: IcsCalendar): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Verumsell SRL//GED Get Expiration Date//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(cal.name)}`,
    `REFRESH-INTERVAL;VALUE=DURATION:${cal.refresh}`,
    `X-PUBLISHED-TTL:${cal.refresh}`,
  ];

  for (const e of cal.events) {
    const end = new Date(Date.UTC(e.date.getUTCFullYear(), e.date.getUTCMonth(), e.date.getUTCDate() + 1));
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${stamp(cal.now)}`,
      `DTSTART;VALUE=DATE:${ymd(e.date)}`,
      `DTEND;VALUE=DATE:${ymd(end)}`,
      `SUMMARY:${escapeText(e.summary)}`,
      `DESCRIPTION:${escapeText(e.description)}`,
      `URL:${e.url}`,
      "TRANSP:TRANSPARENT"
    );
    if (e.alarmDaysBefore && e.alarmDaysBefore > 0) {
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escapeText(e.summary)}`,
        `TRIGGER:-P${e.alarmDaysBefore}D`,
        "END:VALARM"
      );
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
