// The sandbox's audit report as one self-contained HTML file, for the
// inspection pack it builds in the browser (the product puts its PDF there).
// Same sections as the sandbox's printable report (app/sandbox/_views/ExportView).

import type { SandboxObligation } from "./seed";
import type { Status } from "@/lib/domain/status";

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export interface ReportLabels {
  title: string;
  company: string;
  generatedOn: string;
  totals: string;
  legalBasis: string;
  evidence: string;
  noEvidence: string;
  status: Record<Status, string>;
  colObligation: string;
  colValidUntil: string;
  colStatus: string;
  colArea: string;
  colOwner: string;
  auditTitle: string;
  auditEmpty: string;
  lang: string;
}

export function buildSandboxReportHtml(input: {
  labels: ReportLabels;
  tenantName: string;
  today: string;
  obligations: SandboxObligation[];
  statusOf: (o: SandboxObligation) => Status;
  ownerOf: (o: SandboxObligation) => string | null;
}): string {
  const L = input.labels;
  const rows = [...input.obligations].sort((a, b) => a.validUntil.localeCompare(b.validUntil));
  const counts = { valid: 0, soon: 0, overdue: 0 };
  for (const o of rows) counts[input.statusOf(o)] += 1;
  const color: Record<Status, string> = { valid: "#1E7A49", soon: "#a87204", overdue: "#CE4331" };

  const table = rows
    .map((o) => {
      const st = input.statusOf(o);
      const ev = o.evidence.length
        ? o.evidence.map((e) => `${esc(e.fileName)} · ${esc(e.sha256.slice(0, 12))}`).join("<br>")
        : esc(L.noEvidence);
      return `<tr><td>${esc(o.title)}<div class="sub">${esc(o.subjectLabel)}</div></td><td>${esc(o.legalBasis ?? "—")}</td><td class="mono">${o.validUntil}</td><td style="color:${color[st]}"><b>${esc(L.status[st])}</b></td><td>${esc(o.area ?? "—")}</td><td>${esc(input.ownerOf(o) ?? "—")}</td><td class="mono small">${ev}</td></tr>`;
    })
    .join("");

  const audit = rows
    .filter((o) => o.audit.length)
    .map(
      (o) =>
        `<div class="grp"><div class="gt">${esc(o.title)}</div>${[...o.audit]
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          .map((a) => `<div class="mono small">${esc(a.createdAt)} · ${esc(a.actor)} · ${esc(a.summary)}</div>`)
          .join("")}</div>`
    )
    .join("");

  return `<!doctype html><html lang="${L.lang}"><head><meta charset="utf-8"><title>${esc(L.title)} — ${esc(input.tenantName)}</title>
<style>body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#16211C;margin:32px;font-size:13px}h1{font-size:22px;margin:0}h2{font-size:15px;margin:28px 0 8px}
.mono{font-family:ui-monospace,Menlo,Consolas,monospace}.small{font-size:11px}.sub{color:#5d6b63;font-size:11.5px}
.head{display:flex;justify-content:space-between;border-bottom:2px solid #16211C;padding-bottom:12px}.sum{display:flex;gap:18px;margin-top:14px}
table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:6px 8px;border-bottom:1px solid #dde2db}th{font-size:11px;text-transform:uppercase;color:#5d6b63}
.grp{margin-bottom:10px}.gt{font-weight:600}@media print{body{margin:12mm}}</style></head><body>
<div class="head"><div><h1>${esc(L.title)}</h1><div>${esc(L.company)}: <b>${esc(input.tenantName)}</b></div></div><div class="mono small">${esc(L.generatedOn)} ${input.today}<br>GED — getexpirationdate.com</div></div>
<div class="sum"><span>${esc(L.totals)}: <b>${rows.length}</b></span><span style="color:${color.valid}">${esc(L.status.valid)}: <b>${counts.valid}</b></span><span style="color:${color.soon}">${esc(L.status.soon)}: <b>${counts.soon}</b></span><span style="color:${color.overdue}">${esc(L.status.overdue)}: <b>${counts.overdue}</b></span></div>
<table style="margin-top:16px"><thead><tr><th>${esc(L.colObligation)}</th><th>${esc(L.legalBasis)}</th><th>${esc(L.colValidUntil)}</th><th>${esc(L.colStatus)}</th><th>${esc(L.colArea)}</th><th>${esc(L.colOwner)}</th><th>${esc(L.evidence)}</th></tr></thead><tbody>${table}</tbody></table>
<h2>${esc(L.auditTitle)}</h2>${audit || `<p>${esc(L.auditEmpty)}</p>`}
</body></html>`;
}
