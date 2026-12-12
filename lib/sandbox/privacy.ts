// The sandbox's copy of lib/data/privacy.ts: find a person, export what GED
// holds about them, or anonymise them, against the in-memory register. Same
// matching rules as the product (an account is found by email only; a name is
// matched anywhere in titles, subjects, documents and the audit trail), same
// result shape for the page, nothing leaves the browser tab.
//
// Pure functions over SandboxState, so they can be tested without React.

import type { SandboxState } from "./seed";

export const MIN_NAME_LENGTH = 3;

export interface SandboxPersonQuery {
  name: string | null;
  email: string | null;
}

export interface SandboxPersonMatch {
  query: SandboxPersonQuery;
  account: { memberId: string; email: string; name: string; role: string } | null;
  obligations: {
    id: string;
    title: string;
    subjectLabel: string;
    validUntil: string;
    owned: boolean;
    named: boolean;
    evidence: { id: string; fileName: string; uploadedAt: string; sha256: string }[];
  }[];
  documents: { obligationId: string; id: string; title: string; createdAt: string }[];
  auditEntries: { obligationId: string; id: string; createdAt: string; actor: string; summary: string; byPerson: boolean }[];
  alerts: { obligationId: string; id: string; type: string; sentTo: string; sentAt: string }[];
  isFallbackRecipient: boolean;
}

export type QueryError = { key: "privacy.error.empty" } | { key: "privacy.error.nameTooShort"; min: number } | { key: "team.error.email" };

/** Same rules as the product's normalizeQuery; returns the error key instead of throwing. */
export function normalizeSandboxQuery(raw: { name?: string; email?: string }): SandboxPersonQuery | QueryError {
  const name = raw.name?.trim().replace(/\s+/g, " ") || null;
  const email = raw.email?.trim().toLowerCase() || null;
  if (!name && !email) return { key: "privacy.error.empty" };
  if (name && name.length < MIN_NAME_LENGTH) return { key: "privacy.error.nameTooShort", min: MIN_NAME_LENGTH };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { key: "team.error.email" };
  return { name, email };
}

export function isQueryError(q: SandboxPersonQuery | QueryError): q is QueryError {
  return "key" in q;
}

function regexLiteral(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function contains(text: string, needle: string | null): boolean {
  return Boolean(needle) && text.toLowerCase().includes(needle!.toLowerCase());
}

function mentions(text: string, q: SandboxPersonQuery): boolean {
  return contains(text, q.name) || contains(text, q.email);
}

export function scrubText(text: string, q: SandboxPersonQuery, replacement: string, extra: string[] = []): string {
  let out = text;
  for (const needle of [q.email, q.name, ...extra]) {
    if (needle) out = out.replace(new RegExp(regexLiteral(needle), "gi"), replacement);
  }
  return out;
}

/** A short, stable, non-cryptographic reference (FNV-1a) — the browser has no node:crypto. */
export function sandboxSubjectRef(q: SandboxPersonQuery): string {
  const input = `${(q.name ?? "").toLowerCase()}|${q.email ?? ""}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0").slice(0, 6);
}

export function findInSandbox(state: SandboxState, q: SandboxPersonQuery): SandboxPersonMatch {
  const member = q.email ? state.members.find((m) => m.email.toLowerCase() === q.email) : undefined;
  const account = member ? { memberId: member.id, email: member.email, name: member.name, role: member.role } : null;
  const actorName = member?.name ?? null;

  const obligations: SandboxPersonMatch["obligations"] = [];
  const documents: SandboxPersonMatch["documents"] = [];
  const auditEntries: SandboxPersonMatch["auditEntries"] = [];
  const alerts: SandboxPersonMatch["alerts"] = [];

  for (const o of state.obligations) {
    const owned = Boolean(member) && o.ownerId === member!.id;
    const named = mentions(o.title, q) || mentions(o.subjectLabel, q);
    if (owned || named) {
      obligations.push({
        id: o.id,
        title: o.title,
        subjectLabel: o.subjectLabel,
        validUntil: o.validUntil,
        owned,
        named,
        evidence: o.evidence.map((e) => ({ id: e.id, fileName: e.fileName, uploadedAt: e.uploadedAt, sha256: e.sha256 })),
      });
    }
    for (const d of o.documents) {
      if (mentions(d.title, q) || mentions(d.body, q)) {
        documents.push({ obligationId: o.id, id: d.id, title: d.title, createdAt: d.createdAt });
      }
    }
    for (const a of o.audit) {
      const byPerson = Boolean(actorName) && a.actor === actorName;
      if (byPerson || mentions(a.summary, q)) {
        auditEntries.push({ obligationId: o.id, id: a.id, createdAt: a.createdAt, actor: a.actor, summary: a.summary, byPerson });
      }
    }
    for (const al of o.alerts) {
      if (q.email && al.sentTo.toLowerCase() === q.email) {
        alerts.push({ obligationId: o.id, id: al.id, type: al.type, sentTo: al.sentTo, sentAt: al.sentAt });
      }
    }
  }

  return {
    query: q,
    account,
    obligations,
    documents,
    auditEntries,
    alerts,
    isFallbackRecipient: Boolean(q.email) && state.tenant.alertRecipient.toLowerCase() === q.email,
  };
}

export function sandboxCounts(m: SandboxPersonMatch) {
  return {
    account: m.account ? 1 : 0,
    obligations: m.obligations.length,
    evidenceFiles: m.obligations.reduce((n, o) => n + o.evidence.length, 0),
    documents: m.documents.length,
    auditEntries: m.auditEntries.length,
    alerts: m.alerts.length,
  };
}

/** The JSON the "Download the export" button saves — same shape as the product's buildExport. */
export function buildSandboxExport(m: SandboxPersonMatch, tenantName: string, now: Date = new Date()) {
  return {
    format: "GED personal data export",
    generatedAt: now.toISOString(),
    controller: tenantName,
    processor: "Verumsell SRL (GED)",
    sandbox: true,
    query: m.query,
    account: m.account ? { email: m.account.email, name: m.account.name, role: m.account.role } : null,
    isFallbackAlertRecipient: m.isFallbackRecipient,
    obligations: m.obligations.map((o) => ({
      title: o.title,
      subject: o.subjectLabel,
      validUntil: o.validUntil,
      relation: [...(o.owned ? ["owner"] : []), ...(o.named ? ["named"] : [])],
      evidence: o.evidence.map((e) => ({ fileName: e.fileName, uploadedAt: e.uploadedAt, sha256: e.sha256 })),
    })),
    documents: m.documents.map((d) => ({ title: d.title, createdAt: d.createdAt })),
    auditTrail: m.auditEntries.map((a) => ({ at: a.createdAt, actor: a.actor, summary: a.summary })),
    alerts: m.alerts.map((a) => ({ type: a.type, sentTo: a.sentTo, sentAt: a.sentAt })),
  };
}

export interface SandboxErasureResult {
  obligationsAnonymised: number;
  obligationsUnassigned: number;
  documentsAnonymised: number;
  auditAnonymised: number;
  alertsAnonymised: number;
  filesDeleted: number;
  membershipRemoved: boolean;
}

/**
 * Anonymises one person, exactly as erasePersonalData does: names and emails
 * replaced everywhere, ownership withdrawn, membership removed, the fallback
 * recipient cleared, evidence files of naming obligations deleted on request.
 * Refuses the visitor's own member ("self"), like the product.
 */
export function eraseInSandbox(
  state: SandboxState,
  q: SandboxPersonQuery,
  opts: { deleteEvidenceFiles: boolean; replacement: string; selfMemberId: string | null }
): { state: SandboxState; result: SandboxErasureResult } | { error: "self" } {
  const match = findInSandbox(state, q);
  if (match.account && match.account.memberId === opts.selfMemberId) return { error: "self" };

  const r = opts.replacement;
  const actorName = match.account?.name ?? null;
  const extra = actorName ? [actorName] : [];
  const result: SandboxErasureResult = {
    obligationsAnonymised: 0,
    obligationsUnassigned: 0,
    documentsAnonymised: match.documents.length,
    auditAnonymised: match.auditEntries.length,
    alertsAnonymised: match.alerts.length,
    filesDeleted: 0,
    membershipRemoved: Boolean(match.account),
  };
  const byId = new Map(match.obligations.map((o) => [o.id, o]));

  const obligations = state.obligations.map((o) => {
    const hit = byId.get(o.id);
    let next = o;
    if (hit?.named) {
      result.obligationsAnonymised += 1;
      next = { ...next, title: scrubText(o.title, q, r), subjectLabel: scrubText(o.subjectLabel, q, r) };
      if (opts.deleteEvidenceFiles && o.evidence.length) {
        result.filesDeleted += o.evidence.length;
        next = { ...next, evidence: [] };
      }
    }
    if (hit?.owned) {
      result.obligationsUnassigned += 1;
      next = { ...next, ownerId: null };
    }
    return {
      ...next,
      documents: next.documents.map((d) => ({ ...d, title: scrubText(d.title, q, r, extra), body: scrubText(d.body, q, r, extra) })),
      audit: next.audit.map((a) => ({
        ...a,
        actor: actorName && a.actor === actorName ? r : a.actor,
        summary: scrubText(a.summary, q, r, extra),
        assignedTo: a.assignedTo && match.account && a.assignedTo === match.account.memberId ? undefined : a.assignedTo,
      })),
      alerts: next.alerts.map((al) => (q.email && al.sentTo.toLowerCase() === q.email ? { ...al, sentTo: r } : al)),
    };
  });

  return {
    state: {
      ...state,
      tenant: match.isFallbackRecipient ? { ...state.tenant, alertRecipient: "" } : state.tenant,
      members: match.account ? state.members.filter((m) => m.id !== match.account!.memberId) : state.members,
      obligations,
    },
    result,
  };
}

/**
 * Two people a visitor can try without guessing: a worker named in the
 * register (no account) and a team member (account + email), taken from the
 * seed so all three sandboxes get their own.
 */
export function suggestedPeople(state: SandboxState, selfMemberId: string | null): { name?: string; email?: string }[] {
  const out: { name?: string; email?: string }[] = [];
  const named = state.obligations.find(
    (o) => o.subjectType === "PERSON" && /^\p{Lu}[\p{L}'-]+ \p{Lu}[\p{L}'-]+$/u.test(o.subjectLabel)
  );
  if (named) out.push({ name: named.subjectLabel });
  const member = state.members.find(
    (m) => m.id !== selfMemberId && !m.pending && state.obligations.some((o) => o.ownerId === m.id)
  );
  if (member) out.push({ name: member.name, email: member.email });
  return out;
}
