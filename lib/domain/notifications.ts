// The bell. Notifications are not stored: they are derived, every time, from
// what is already in the register and the audit trail — so there is nothing
// to keep in sync and nothing that can say "overdue" about an obligation
// that has since been renewed. Pure: the inputs come from lib/data.
//
// What a person is told about:
//   - their own obligations that are overdue          → "overdue"
//   - their own obligations due within 7 days         → "dueSoon"
//   - obligations someone else assigned to them       → "assigned" (14 days)
//   - admins only: urgent obligations with no owner   → "unassigned"
//
// Each notification carries the moment it became true (the day it lapsed,
// the day it entered the 7-day window, the moment it was assigned); it is
// "new" if that moment is after the person last opened the list.

import type { ObligationType } from "@prisma/client";
import { daysUntil } from "./status";

export const DUE_SOON_DAYS = 7;
export const ASSIGNED_LOOKBACK_DAYS = 14;
export const NOTIFICATION_CAP = 30;
/** Someone who has never opened the list sees the last week as new. */
export const DEFAULT_SEEN_WINDOW_DAYS = 7;

const DAY = 86_400_000;

export type NotificationKind = "overdue" | "dueSoon" | "assigned" | "unassigned";

export interface NotifObligation {
  id: string;
  title: string;
  type: ObligationType;
  validUntil: Date;
}

export interface NotifAssignment {
  obligationId: string;
  title: string;
  type: ObligationType;
  validUntil: Date;
  at: Date;
  actorName: string | null;
}

export interface Notification {
  id: string;
  kind: NotificationKind;
  obligationId: string;
  title: string;
  type: ObligationType;
  validUntil: Date;
  at: Date;
  actorName: string | null;
  isNew: boolean;
}

function utcMidnight(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** When an obligation's urgency became true: the day it lapsed, or the day it came within 7 days. */
function becameUrgentAt(validUntil: Date, now: Date): { kind: "overdue" | "dueSoon"; at: Date } | null {
  const days = daysUntil(validUntil, now);
  if (days < 0) return { kind: "overdue", at: utcMidnight(validUntil) };
  if (days <= DUE_SOON_DAYS) {
    return { kind: "dueSoon", at: new Date(utcMidnight(validUntil).getTime() - DUE_SOON_DAYS * DAY) };
  }
  return null;
}

export function lastSeenOrDefault(cookieValue: string | undefined, now: Date): Date {
  const parsed = cookieValue ? new Date(cookieValue) : null;
  if (parsed && !Number.isNaN(parsed.getTime()) && parsed.getTime() <= now.getTime()) return parsed;
  return new Date(now.getTime() - DEFAULT_SEEN_WINDOW_DAYS * DAY);
}

export function buildNotifications(input: {
  mine: NotifObligation[];
  unassigned: NotifObligation[];
  assignedToMe: NotifAssignment[];
  isAdmin: boolean;
  lastSeen: Date;
  now: Date;
}): Notification[] {
  const out: Notification[] = [];
  const isNew = (at: Date) => at.getTime() > input.lastSeen.getTime();

  for (const o of input.mine) {
    const u = becameUrgentAt(o.validUntil, input.now);
    if (!u) continue;
    out.push({ id: `${u.kind}:${o.id}`, kind: u.kind, obligationId: o.id, title: o.title, type: o.type, validUntil: o.validUntil, at: u.at, actorName: null, isNew: isNew(u.at) });
  }

  if (input.isAdmin) {
    for (const o of input.unassigned) {
      const u = becameUrgentAt(o.validUntil, input.now);
      if (!u) continue;
      out.push({ id: `unassigned:${o.id}`, kind: "unassigned", obligationId: o.id, title: o.title, type: o.type, validUntil: o.validUntil, at: u.at, actorName: null, isNew: isNew(u.at) });
    }
  }

  // Only the latest assignment per obligation; the audit trail can hold several.
  const seenAssigned = new Set<string>();
  for (const a of [...input.assignedToMe].sort((x, y) => y.at.getTime() - x.at.getTime())) {
    if (seenAssigned.has(a.obligationId)) continue;
    seenAssigned.add(a.obligationId);
    out.push({ id: `assigned:${a.obligationId}`, kind: "assigned", obligationId: a.obligationId, title: a.title, type: a.type, validUntil: a.validUntil, at: a.at, actorName: a.actorName, isNew: isNew(a.at) });
  }

  return out.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, NOTIFICATION_CAP);
}

export function unreadCount(list: Notification[]): number {
  return list.filter((n) => n.isNew).length;
}
