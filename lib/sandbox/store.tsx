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

const STORAGE_KEY = "ged_sandbox_v1";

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
  /** The member whose name mutations are attributed to, from the active role. */
  actorName: string;
  setRole: (role: SandboxRole) => void;
  statusOf: (o: SandboxObligation) => Status;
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

const SandboxContext = createContext<SandboxApi | null>(null);

const ACTOR_BY_ROLE: Record<SandboxRole, string> = {
  ADMIN: "Andrei Pop",
  MANAGER: "Elena Munteanu",
  VIEWER: "Ioana Radu",
};

export function SandboxProvider({ children }: { children: ReactNode }) {
  // Seeded in an effect, never in the initial render: the seed is relative to
  // "today" and sessionStorage is client-only, so doing it during render would
  // guarantee a hydration mismatch. `null` until mounted.
  const [state, setState] = useState<SandboxState | null>(null);

  useEffect(() => {
    let loaded: SandboxState | null = null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SandboxState;
        // A seed written on a previous day has stale traffic-light offsets,
        // and an older version has a different shape — reseed either way.
        if (parsed.version === SANDBOX_VERSION && parsed.seededOn === new Date().toISOString().slice(0, 10)) {
          loaded = parsed;
        }
      }
    } catch {
      // Private mode, blocked storage, corrupt JSON — fall through to a fresh seed.
    }
    setState(loaded ?? buildSeed());
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Over quota or blocked: the sandbox still works for this page view.
    }
  }, [state]);

  const api = useMemo<SandboxApi | null>(() => {
    if (!state) return null;

    const actorName = ACTOR_BY_ROLE[state.role];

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

    function withAudit(o: SandboxObligation, summary: string): SandboxObligation {
      return {
        ...o,
        audit: [...o.audit, { id: newId("au"), createdAt: nowStamp(), actor: actorName, summary }],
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
        audit: [{ id: newId("au"), createdAt: nowStamp(), actor: actorName, summary }],
        alerts: [],
      };
    }

    return {
      state,
      actorName,
      setRole: (role) => setState((prev) => (prev ? { ...prev, role } : prev)),

      statusOf: (o) => deriveStatus(o.validUntil, state.tenant.expiringSoonDays),

      areas: Array.from(
        new Set(state.obligations.map((o) => o.area).filter((a): a is string => !!a))
      ).sort((a, b) => a.localeCompare(b, "ro")),

      siteName: (id) => state.sites.find((s) => s.id === id)?.name ?? null,

      memberLabel: (id) => {
        const m = state.members.find((x) => x.id === id);
        return m ? m.name || m.email : null;
      },

      obligation: (id) => state.obligations.find((o) => o.id === id),

      createObligation: (input) => {
        const created = makeObligation(input, "a creat obligația");
        setState((prev) => (prev ? { ...prev, obligations: [created, ...prev.obligations] } : prev));
        return created.id;
      },

      updateObligation: (id, input) => {
        patchObligation(id, (o) => withAudit({ ...o, ...fromInput(input) }, "a modificat obligația"));
      },

      renewObligation: (id, explicitValidUntil) => {
        patchObligation(id, (o) => {
          const next = o.recurrence
            ? nextCycle(o.validUntil, o.recurrence)
            : explicitValidUntil ?? o.validUntil;
          return withAudit(
            { ...o, validFrom: o.validUntil, issuedOn: o.validUntil, validUntil: next },
            `a reînnoit obligația până la ${next}`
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
            `a încărcat dovada „${fileName}”`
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
            `a actualizat valabilitatea din certificat (${validUntil})`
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
          reviewTitle: reviewDue ? `Revizuire — ${doc.title}` : undefined,
          reviewDue,
        };

        setState((prev) => {
          if (!prev) return prev;
          const obligations = prev.obligations.map((o) =>
            o.id === obligationId
              ? withAudit({ ...o, documents: [...o.documents, saved] }, `a generat documentul „${doc.title}”`)
              : o
          );

          // The real generator spawns a review obligation that tracks the
          // document's own next review date — that's the point of "salvează
          // și urmărește revizuirea", so the sandbox does it too.
          if (reviewDue) {
            obligations.unshift(
              makeObligation(
                {
                  type: "CUSTOM",
                  subjectType: "DOCUMENT",
                  title: `Revizuire — ${doc.title}`,
                  subjectLabel: doc.title,
                  area: "SSM",
                  siteId: prev.sites[0]?.id ?? null,
                  ownerId: prev.members[0]?.id ?? null,
                  validFrom: createdAt,
                  validUntil: reviewDue,
                  recurrence: reviewRecurrence,
                  legalBasis: doc.legalBasis,
                },
                "a creat obligația de revizuire a documentului"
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
        const created = rows.map((r) => makeObligation(r, "a importat obligația dintr-un fișier"));
        setState((prev) => (prev ? { ...prev, obligations: [...created, ...prev.obligations] } : prev));
        return created.length;
      },

      confirmSetup: (rows, answers) => {
        const created = rows.map((r) => makeObligation(r, "a adăugat obligația din catalogul legal"));
        setState((prev) =>
          prev
            ? { ...prev, intakeAnswers: answers, obligations: [...created, ...prev.obligations] }
            : prev
        );
        return created.length;
      },

      reset: () => {
        try {
          sessionStorage.removeItem(STORAGE_KEY);
        } catch {
          // Nothing to clear — the fresh seed below is what matters.
        }
        setState(buildSeed());
      },
    };
  }, [state]);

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
