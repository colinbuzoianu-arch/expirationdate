"use client";

// Mirror of app/dashboard/scan, end to end: camera, pick the obligation,
// attach, read, confirm. The photo never leaves the device — only its name
// is recorded — and the read is the sandbox's simulated certificate reader.

import Link from "next/link";
import { useRef } from "react";
import { daysUntil, deriveStatus } from "@/lib/domain/status";
import { formatDataDate } from "@/lib/i18n/dates";
import { useSandbox, can, nextCycle } from "@/lib/sandbox/store";
import { looksMedical, simulateCertificateRead } from "@/lib/sandbox/documents";
import type { ExtractedFields } from "@/lib/ocr/types";
import { PageHeader } from "@/components/app/PageHeader";
import { ScanFlow, type ScanCandidate } from "@/components/app/ScanFlow";

const RANK = { overdue: 0, soon: 1, valid: 2 } as const;

export function ScanView() {
  const sb = useSandbox();
  const { t, s, locale, state, href } = sb;
  const now = new Date();
  // evidenceId → the obligation it belongs to, for the read/apply steps.
  // A ref: the flow spans several renders as the store updates.
  const owners = useRef(new Map<string, string>()).current;
  // evidenceId → the scanned file's name, for the health-data check.
  const names = useRef(new Map<string, string>()).current;

  if (!can(state.role, "obligation.update")) {
    return (
      <div className="detail-card" style={{ marginTop: 16 }}>
        <p className="alert-error">{s.viewerBlocked}</p>
        <Link href={href("/register")} className="btn btn-ghost">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  const candidates: ScanCandidate[] = [...state.obligations]
    .sort((a, b) => a.validUntil.localeCompare(b.validUntil))
    .map((o) => {
      const until = new Date(`${o.validUntil}T00:00:00Z`);
      return {
        id: o.id,
        title: o.title,
        meta: [o.subjectLabel, sb.siteName(o.siteId) ?? o.area].filter(Boolean).join(" · "),
        date: formatDataDate(until, locale),
        status: deriveStatus(until, now, state.tenant.expiringSoonDays),
        mine: o.ownerId === sb.me?.id,
      };
    })
    .sort((a, b) => RANK[a.status] * 2 + Number(!a.mine) - (RANK[b.status] * 2 + Number(!b.mine)));

  return (
    <>
      <PageHeader title={t("scan.title")} searchPlaceholder="" />
      <p className="pg-intro">{t("scan.intro")}</p>
      <ScanFlow
        locale={locale}
        tenantId="sandbox"
        candidates={candidates}
        obligationHref={(id) => href(`/obligations/${id}`)}
        uploadFile={async (_obligationId, file) => ({
          fileName: file.name || "certificat.jpg",
          storagePath: "sandbox",
          sha256: "0".repeat(64),
        })}
        actions={{
          attach: async (obligationId, input) => {
            const before = new Set(sb.obligation(obligationId)?.evidence.map((e) => e.id) ?? []);
            sb.addEvidence(obligationId, input.fileName);
            // The store updates asynchronously; the id only has to be stable
            // for this flow, so mint one that maps back to the obligation.
            const evidenceId = `scan-${obligationId}-${before.size}`;
            owners.set(evidenceId, obligationId);
            names.set(evidenceId, input.fileName);
            return { ok: true as const, evidenceId };
          },
          read: async (evidenceId) => {
            const o = sb.obligation(owners.get(evidenceId) ?? "");
            if (!o) return { ok: false as const, error: t("ocr.error.generic") };
            // A beat, so the "Reading…" state is visible as it is in the product.
            await new Promise((r) => setTimeout(r, 900));
            const fileName = names.get(evidenceId) ?? "";
            if (looksMedical(fileName)) {
              const ev = [...o.evidence].reverse().find((e) => e.fileName === fileName);
              if (ev) sb.removeMedicalEvidence(o.id, ev.id);
              return { ok: false as const, error: t("ocr.medicalRemoved"), removed: true as const };
            }
            const sim = simulateCertificateRead(o, state.tenant.country);
            // A scan is of a NEW certificate: issued today, valid one cycle
            // from today (a year for one-offs). The simulated reader alone
            // would hand back the dates already on file.
            const today = new Date().toISOString().slice(0, 10);
            const data: ExtractedFields = {
              validUntil: nextCycle(today, o.recurrence ?? "P1Y"),
              issuedOn: today,
              issuer: sim.issuer,
              referenceNumber: sim.reference,
              confidence: sim.confidence,
              rawExcerpt: s.ocrSandboxNote,
            };
            return { ok: true as const, data };
          },
          apply: async (evidenceId, fields) => {
            const obligationId = owners.get(evidenceId);
            const o = obligationId ? sb.obligation(obligationId) : undefined;
            if (!o || !fields.validUntil) return { ok: false as const, error: t("error.generic") };
            const ev = o.evidence[o.evidence.length - 1];
            sb.applyExtraction(o.id, ev?.id ?? "", fields.validUntil);
            return { ok: true as const };
          },
          dismiss: async () => ({ ok: true as const }),
        }}
      />
      <p className="cal-private">{s.evidenceSandboxNote}</p>
    </>
  );
}
