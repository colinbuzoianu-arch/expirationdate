// Plain HTML strings, no React Email — keeps the dependency light. Dates are
// always ISO/mono, never locale-formatted (same rule as lib/domain/format.ts).
// English only this pass.

import { formatDate } from "@/lib/domain/format";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export interface TemplateContext {
  obligationId: string;
  title: string;
  validUntil: Date;
  legalBasis: string | null;
  daysUntilExpiry: number;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function obligationLink(obligationId: string): string {
  return `${SITE_URL}/dashboard/obligations/${obligationId}`;
}

function legalBasisLine(legalBasis: string | null): string {
  return legalBasis
    ? `<p>Legal basis: ${escapeHtml(legalBasis)}</p>`
    : "";
}

function footer(): string {
  return `<p style="font-size:12px;color:#666;margin-top:24px;">You're receiving this because you're the designated owner for this obligation in GED. Manage alert settings in your dashboard.</p>`;
}

export function reminderEmail(ctx: TemplateContext): { subject: string; html: string } {
  const date = formatDate(ctx.validUntil);
  const subject = `[GED] ${ctx.title} expires in ${ctx.daysUntilExpiry} days`;
  const html = `
    <p><strong>${escapeHtml(ctx.title)}</strong></p>
    <p>Valid until: <span style="font-family:monospace">${date}</span></p>
    ${legalBasisLine(ctx.legalBasis)}
    <p><a href="${obligationLink(ctx.obligationId)}">View obligation</a></p>
    ${footer()}
  `.trim();
  return { subject, html };
}

export function overdueEmail(ctx: TemplateContext): { subject: string; html: string } {
  const date = formatDate(ctx.validUntil);
  const subject = `[GED] OVERDUE: ${ctx.title} expired on ${date}`;
  const html = `
    <p><strong>${escapeHtml(ctx.title)}</strong></p>
    <p>Expired: <span style="font-family:monospace;color:#CE4331;font-weight:bold">${date}</span></p>
    ${legalBasisLine(ctx.legalBasis)}
    <p><a href="${obligationLink(ctx.obligationId)}">View obligation</a></p>
    ${footer()}
  `.trim();
  return { subject, html };
}

export function overdueRepeatEmail(
  ctx: TemplateContext & { daysOverdue: number }
): { subject: string; html: string } {
  const date = formatDate(ctx.validUntil);
  const subject = `[GED] Still overdue: ${ctx.title} (${ctx.daysOverdue} days past expiry)`;
  const html = `
    <p><strong>${escapeHtml(ctx.title)}</strong></p>
    <p>Expired: <span style="font-family:monospace;color:#CE4331;font-weight:bold">${date}</span> — ${ctx.daysOverdue} days ago</p>
    ${legalBasisLine(ctx.legalBasis)}
    <p><a href="${obligationLink(ctx.obligationId)}">View obligation</a></p>
    ${footer()}
  `.trim();
  return { subject, html };
}
