// Shared shell for the localized emails (team invitation, weekly digest).
// Inline styles only — mail clients ignore <style> blocks unevenly. Brand
// tokens from app/globals.css, written out as hex because CSS variables
// don't survive email clients either.

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const EMAIL_COLORS = {
  ink: "#16211C",
  paper: "#ECEFE9",
  signal: "#1E7A49",
  muted: "#5C6660",
  line: "#CBD0C7",
  overdueBg: "#F6DAD5",
  overdueInk: "#9E2F23",
  soonBg: "#F8E7BF",
  soonInk: "#6B4A00",
} as const;

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function button(href: string, label: string): string {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;background:${EMAIL_COLORS.signal};color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:10px">${escapeHtml(label)}</a>`;
}

/** `lang` sets the document language so screen readers pronounce it right. */
export function emailLayout(lang: string, body: string, footer: string): string {
  return `<!doctype html>
<html lang="${lang}">
<body style="margin:0;padding:0;background:${EMAIL_COLORS.paper}">
<div style="max-width:560px;margin:0 auto;padding:28px 20px;font-family:'IBM Plex Sans',Arial,sans-serif;color:${EMAIL_COLORS.ink};font-size:15px;line-height:1.55">
<p style="margin:0 0 20px;font-family:Arial,sans-serif;font-weight:800;font-size:20px;letter-spacing:-0.02em">GED</p>
<div style="background:#ffffff;border:1px solid ${EMAIL_COLORS.line};border-radius:14px;padding:24px">
${body}
</div>
<p style="margin:18px 4px 0;font-size:12px;color:${EMAIL_COLORS.muted}">${footer}</p>
</div>
</body>
</html>`;
}
