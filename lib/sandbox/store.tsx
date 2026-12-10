"use client";

// The sandbox's "backend". Every mutation the real app does through a Server
// Action lands here instead, against state held in React and mirrored into
// sessionStorage — so a visitor can create, edit, renew, import and export
// for a whole session without an account, and nothing they do outlives the
// tab. Mutations append to the audit trail exactly like the real data layer
// does, because the audit log is one of the things worth showing off.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createTranslator, type I18nKey, type Locale } from "@/lib/i18n";
import type { ActivityKind } from "@/lib/domain/activity";
import type { ObligationRow } from "@/lib/domain/today";
import { nextCycle as domainNextCycle } from "@/lib/domain/recurrence";
import {
  daysUntil as domainDaysUntil,
  deriveStatus as domainDeriveStatus,
  type Status,
} from "@/lib/domain/status";
import {
  buildSeed,
  SANDBOX_VERSION,
  type SandboxAlertEntry,
  type SandboxDocument,
  type SandboxObligation,
  type SandboxRole,
  type SandboxState,
} from "./seed";
import { fill, sandboxStrings, SANDBOX_BASE, SANDBOX_HOME, type SandboxStrings } from "./t";

/**
 * One key per sandbox. The three sandboxes run in the same tab's storage, and
 * a Romanian register under a German UI would be nonsense — so the language
 * is part of the key, and the stored state carries its own locale as a second
 * guard. The pre-locale key ("ged_sandbox_v1") is not read any more: a visitor
 * still holding one simply gets a fresh seed, which the version bump would
 * have forced anyway.
 */
function storageKey(locale: Locale): string {
  return `ged_sandbox_v1_${locale}`;
}

// --- status ----------------------------------------------------------------
//
// Thin string-date adapters over lib/domain/status.ts. The traffic light is
// the product; a sandbox that computed it independently could show a colour
// the real app wouldn't.

export type { Status } from "@/lib/domain/status";

function asDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

export function daysUntil(validUntil: string, now: Date = new Date()): number {
  return domainDaysUntil(asDate(validUntil), now);
}

export function deriveStatus(
  validUntil: string,
  expiringSoonDays: number,
  now: Date = new Date()
): Status {
  return domainDeriveStatus(asDate(validUntil), now, expiringSoonDays);
}

/**
 * Adds an ISO-8601 duration to a date string, over the real implementation
 * in lib/domain/recurrence.ts — the sandbox must renew on exactly the same
 * arithmetic the product does, so this only adapts string↔Date around it.
 */
export function nextCycle(validUntil: string, recurrence: string): string {
  return domainNextCycle(new Date(`${validUntil}T00:00:00Z`), recurrence).toISOString().slice(0, 10);
}

function nowStamp(): string {
  const iso = new Date().toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
}

let idCounter = 0;
function newId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}${idCounter}`;
}

// --- the shape pages consume ------------------------------------------------

export interface ObligationInput {
  type: SandboxObligation["type"];
  subjectType: SandboxObligation["subjectType"];
  title: string;
  subjectLabel: string;
  area: string | null;
  siteId: string | null;
  ownerId: string | null;
  validFrom: string | null;
  validUntil: string;
  recurrence: string | null;
  legalBasis?: string | null;
  catalogueId?: string | null;
}

interface SandboxApi {
  state: SandboxState;
  /** Which sandbox this is — the only place the language is decided. */
  locale: Locale;
  /** The product's own translator, bound to this sandbox's language. */
  t: (key: I18nKey | (string & {}), vars?: Record<string, string | number>) => string;
  /** The sandbox's own copy (banner, roles, export preview, audit phrases). */
  s: SandboxStrings;
  /** This sandbox's route prefix: "/sandbox", "/de/sandbox" or "/en/sandbox". */
  base: string;
  /** A link inside this sandbox: href("/new") → "/de/sandbox/new". */
  href: (path?: string) => string;
  /** The landing page the chrome's "back to site" link returns to. */
  homeHref: string;
  /** The member whose name mutations are attributed to, from the active role. */
  actorName: string;
  setRole: (role: SandboxRole) => void;
  statusOf: (o: SandboxObligation) => Status;
  /**
   * Every obligation in the row shape lib/domain/today.ts defines — the same
   * shape /dashboard builds from Prisma, so components/app/* renders the
   * sandbox without knowing it is one.
   */
  rows: ObligationRow[];
  /** The audit trail and the sent alerts, merged newest-first, for the feed. */
  activity: (take?: number) => SandboxActivity[];
  areas: string[];
  siteName: (id: string | null) => string | null;
  memberLabel: (id: string | null) => string | null;
  obligation: (id: string) => SandboxObligation | undefined;

  createObligation: (input: ObligationInput) => string;
  updateObligation: (id: string, input: ObligationInput) => void;
  renewObligation: (id: string, explicitValidUntil?: string) => void;
  deleteObligation: (id: string) => void;

  addEvidence: (id: string, fileName: string) => void;
  applyExtraction: (obligationId: string, evidenceId: string, validUntil: string) => void;
  saveDocument: (
    obligationId: string,
    doc: { title: string; legalBasis: string; body: string },
    reviewRecurrence: string | null
  ) => void;

  updateSettings: (patch: { alertsEnabled?: boolean; alertRecipient?: string }) => void;
  importObligations: (rows: ObligationInput[]) => number;
  confirmSetup: (rows: ObligationInput[], answers: Record<string, unknown>) => number;
  reset: () => void;
}

export interface SandboxActivity {
  id: string;
  kind: ActivityKind;
  at: Date;
  text: string;
}

const SandboxContext = createContext<SandboxApi | null>(null);

export function SandboxProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  // Bound per render from the prop, never read off a module-level singleton:
  // Next serves /sandbox, /de/sandbox and /en/sandbox concurrently in one
  // process (see the note in lib/i18n/index.ts).
  const t = useMemo(() => createTranslator(locale), [locale]);
  const s = useMemo(() => sandboxStrings(locale), [locale]);
  const base = SANDBOX_BASE[locale];
  const href = useCallback((path = "") => `${base}${path}`, [base]);

  // Seeded in an effect, never in the initial render: the seed is relative to
  // "today" and sessionStorage is client-only, so doing it during render would
  // guarantee a hydration mismatch. `null` until mounted.
  const [state, setState] = useState<SandboxState | null>(null);

  useEffect(() => {
    let loaded: SandboxState | null = null;
    try {
      const raw = sessionStorage.getItem(storageKey(locale));
      if (raw) {
        const parsed = JSON.parse(raw) as SandboxState;
        // A seed written on a previous day has stale traffic-light offsets,
        // an older version has a different shape, and a state from another
        // language must never be shown here — reseed in all three cases.
        if (
          parsed.version === SANDBOX_VERSION &&
          parsed.locale === locale &&
          parsed.seededOn === new Date().toISOString().slice(0, 10)
        ) {
          loaded = parsed;
        }
      }
    } catch {
      // Private mode, blocked storage, corrupt JSON — fall through to a fresh seed.
    }
    setState(loaded ?? buildSeed(locale));
  }, [locale]);

  useEffect(() => {
    if (!state) return;
    try {
      sessionStorage.setItem(storageKey(locale), JSON.stringify(state));
    } catch {
      // Over quota or blocked: the sandbox still works for this page view.
    }
  }, [state, locale]);

  const api = useMemo<SandboxApi | null>(() => {
    if (!state) return null;

    // Whoever the seed gives that role — so a German sandbox attributes its
    // audit entries to Katrin Brandt, not to a name from the RO company.
    const actorName =
      state.members.find((m) => m.role === state.role)?.name ?? state.members[0]?.name ?? "—";

    function patchObligation(
      id: string,
      fn: (o: SandboxObligation) => SandboxObligation
    ) {
      setState((prev) =>
        prev
          ? { ...prev, obligations: prev.obligations.map((o) => (o.id === id ? fn(o) : o)) }
          : prev
      );
    }

    function withAudit(
      o: SandboxObligation,
      summary: string,
      kind: ActivityKind
    ): SandboxObligation {
      return {
        ...o,
        audit: [
          ...o.audit,
          { id: newId("au"), createdAt: nowStamp(), actor: actorName, summary, kind },
        ],
      };
    }

    function fromInput(input: ObligationInput): Omit<
      SandboxObligation,
      "id" | "evidence" | "documents" | "audit" | "alerts"
    > {
      return {
        type: input.type,
        subjectType: input.subjectType,
        title: input.title,
        subjectLabel: input.subjectLabel,
        area: input.area,
        siteId: input.siteId,
        ownerId: input.ownerId,
        issuedOn: input.validFrom,
        validFrom: input.validFrom,
        validUntil: input.validUntil,
        recurrence: input.recurrence,
        legalBasis: input.legalBasis ?? null,
        catalogueId: input.catalogueId ?? null,
      };
    }

    function makeObligation(input: ObligationInput, summary: string): SandboxObligation {
      const id = newId("ob");
      return {
        id,
        ...fromInput(input),
        evidence: [],
        documents: [],
        audit: [
          { id: newId("au"), createdAt: nowStamp(), actor: actorName, summary, kind: "created" },
        ],
        alerts: [],
      };
    }

    return {
      state,
      locale,
      t,
      s,
      base,
      href,
      homeHref: SANDBOX_HOME[locale],
      actorName,
      setRole: (role) => setState((prev) => (prev ? { ...prev, role } : prev)),

      statusOf: (o) => deriveStatus(o.validUntil, state.tenant.expiringSoonDays),

      rows: state.obligations.map((o) => ({
        id: o.id,
        title: o.title,
        type: o.type,
        subjectLabel: o.subjectLabel,
        area: o.area,
        siteName: state.sites.find((site) => site.id === o.siteId)?.name ?? null,
        ownerLabel: (() => {
          const m = state.members.find((x) => x.id === o.ownerId);
          return m ? m.name || m.email : null;
        })(),
        legalBasis: o.legalBasis,
        validFrom: o.validFrom ? asDate(o.validFrom) : null,
        validUntil: asDate(o.validUntil),
        recurrence: o.recurrence,
        evidenceCount: o.evidence.length,
      })),

      activity: (take = 5) => {
        const entries: SandboxActivity[] = [];
        for (const o of state.obligations) {
          for (const a of o.audit) {
            entries.push({
              id: `au-${a.id}`,
              kind: a.kind ?? "other",
              // "YYYY-MM-DD HH:MM" — the sandbox stores minutes, and like
              // every other date in it this is read as UTC.
              at: new Date(`${a.createdAt.replace(" ", "T")}:00Z`),
              text: a.summary,
            });
          }
          for (const alert of o.alerts) {
            entries.push({
              id: `al-${alert.id}`,
              kind: "alert",
              at: new Date(`${alert.sentAt.replace(" ", "T")}:00Z`),
              text: t("activity.alert", { title: o.title }),
            });
          }
        }
        return entries.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, take);
      },

      areas: Array.from(
        new Set(state.obligations.map((o) => o.area).filter((a): a is string => !!a))
      ).sort((a, b) => a.localeCompare(b, locale)),

      siteName: (id) => state.sites.find((s) => s.id === id)?.name ?? null,

      memberLabel: (id) => {
        const m = state.members.find((x) => x.id === id);
        return m ? m.name || m.email : null;
      },

      obligation: (id) => state.obligations.find((o) => o.id === id),

      createObligation: (input) => {
        const created = makeObligation(input, s.audit.created);
        setState((prev) => (prev ? { ...prev, obligations: [created, ...prev.obligations] } : prev));
        return created.id;
      },

      updateObligation: (id, input) => {
        patchObligation(id, (o) => withAudit({ ...o, ...fromInput(input) }, s.audit.updated, "updated"));
      },

      renewObligation: (id, explicitValidUntil) => {
        patchObligation(id, (o) => {
          const next = o.recurrence
            ? nextCycle(o.validUntil, o.recurrence)
            : explicitValidUntil ?? o.validUntil;
          return withAudit(
            { ...o, validFrom: o.validUntil, issuedOn: o.validUntil, validUntil: next },
            fill(s.audit.renewed, { date: next }),
            "renewed"
          );
        });
      },

      deleteObligation: (id) => {
        setState((prev) =>
          prev ? { ...prev, obligations: prev.obligations.filter((o) => o.id !== id) } : prev
        );
      },

      addEvidence: (id, fileName) => {
        patchObligation(id, (o) =>
          withAudit(
            {
              ...o,
              evidence: [
                ...o.evidence,
                {
                  id: newId("ev"),
                  fileName,
                  uploadedAt: new Date().toISOString().slice(0, 10),
                  // Not a real digest — the sandbox never reads file bytes.
                  // Shown because the audit export references evidence by hash.
                  sha256: Math.random().toString(16).slice(2, 10) + Math.random().toString(16).slice(2, 14),
                },
              ],
            },
            fill(s.audit.evidenceAdded, { name: fileName }),
            "evidence"
          )
        );
      },

      applyExtraction: (obligationId, evidenceId, validUntil) => {
        patchObligation(obligationId, (o) =>
          withAudit(
            {
              ...o,
              validUntil,
              evidence: o.evidence.map((e) =>
                e.id === evidenceId
                  ? { ...e, extractedFields: { ...(e.extractedFields ?? { confidence: "high" }), validUntil } }
                  : e
              ),
            },
            fill(s.audit.extractionApplied, { date: validUntil }),
            "extracted"
          )
        );
      },

      saveDocument: (obligationId, doc, reviewRecurrence) => {
        const createdAt = new Date().toISOString().slice(0, 10);
        const reviewDue = reviewRecurrence ? nextCycle(createdAt, reviewRecurrence) : undefined;
        const saved: SandboxDocument = {
          id: newId("doc"),
          title: doc.title,
          legalBasis: doc.legalBasis,
          createdAt,
          body: doc.body,
          reviewTitle: reviewDue ? fill(s.documentReviewTitle, { title: doc.title }) : undefined,
          reviewDue,
        };

        setState((prev) => {
          if (!prev) return prev;
          const obligations = prev.obligations.map((o) =>
            o.id === obligationId
              ? withAudit(
                  { ...o, documents: [...o.documents, saved] },
                  fill(s.audit.documentGenerated, { title: doc.title }),
                  "document"
                )
              : o
          );

          // The real generator spawns a review obligation that tracks the
          // document's own next review date — that's the point of the
          // "save & track the review" button, so the sandbox does it too.
          if (reviewDue) {
            obligations.unshift(
              makeObligation(
                {
                  type: "CUSTOM",
                  subjectType: "DOCUMENT",
                  title: fill(s.documentReviewTitle, { title: doc.title }),
                  subjectLabel: doc.title,
                  area: s.safetyArea,
                  siteId: prev.sites[0]?.id ?? null,
                  ownerId: prev.members[0]?.id ?? null,
                  validFrom: createdAt,
                  validUntil: reviewDue,
                  recurrence: reviewRecurrence,
                  legalBasis: doc.legalBasis,
                },
                s.audit.reviewCreated
              )
            );
          }

          return { ...prev, obligations };
        });
      },

      updateSettings: (patch) => {
        setState((prev) => (prev ? { ...prev, tenant: { ...prev.tenant, ...patch } } : prev));
      },

      importObligations: (rows) => {
        const created = rows.map((r) => makeObligation(r, s.audit.imported));
        setState((prev) => (prev ? { ...prev, obligations: [...created, ...prev.obligations] } : prev));
        return created.length;
      },

      confirmSetup: (rows, answers) => {
        const created = rows.map((r) => makeObligation(r, s.audit.fromCatalogue));
        setState((prev) =>
          prev
            ? { ...prev, intakeAnswers: answers, obligations: [...created, ...prev.obligations] }
            : prev
        );
        return created.length;
      },

      reset: () => {
        try {
          sessionStorage.removeItem(storageKey(locale));
        } catch {
          // Nothing to clear — the fresh seed below is what matters.
        }
        setState(buildSeed(locale));
      },
    };
  }, [state, locale, t, s, base, href]);

  if (!api) {
    // One paint before the seed lands. Deliberately plain: the chrome around
    // it is already on screen, so a spinner here would just flash.
    return <div className="sandbox-booting" aria-busy="true" />;
  }

  return <SandboxContext.Provider value={api}>{children}</SandboxContext.Provider>;
}

export function useSandbox(): SandboxApi {
  const ctx = useContext(SandboxContext);
  if (!ctx) throw new Error("useSandbox must be used inside <SandboxProvider>");
  return ctx;
}

/** Role → permission, mirroring lib/auth/rbac.ts. */
export type Permission =
  | "obligation.view"
  | "obligation.export"
  | "obligation.create"
  | "obligation.update"
  | "obligation.delete"
  | "tenant.settings"
  | "audit.export";

const MATRIX: Record<SandboxRole, Permission[]> = {
  ADMIN: [
    "obligation.view",
    "obligation.export",
    "obligation.create",
    "obligation.update",
    "obligation.delete",
    "tenant.settings",
    "audit.export",
  ],
  MANAGER: ["obligation.view", "obligation.export", "obligation.create", "obligation.update", "audit.export"],
  VIEWER: ["obligation.view", "obligation.export"],
};

export function can(role: SandboxRole, permission: Permission): boolean {
  return MATRIX[role].includes(permission);
}

export type { SandboxAlertEntry, SandboxObligation, SandboxRole, SandboxState };
