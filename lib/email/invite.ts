// The team invitation, in the inviting tenant's language. Sign-in is
// passwordless, so the button opens /login with the address filled in and
// the magic-link form selected — the invitee only has to press one button.

import type { Role } from "@prisma/client";
import { createTranslator, type Locale } from "@/lib/i18n";
import { SITE_URL, button, emailLayout, escapeHtml, EMAIL_COLORS } from "./layout";

export interface InviteEmailInput {
  locale: Locale;
  email: string;
  tenantName: string;
  inviterName: string;
  role: Role;
}

export function inviteLoginUrl(email: string): string {
  return `${SITE_URL}/login?invite=1&email=${encodeURIComponent(email)}`;
}

export function inviteEmail(input: InviteEmailInput): { subject: string; html: string } {
  const t = createTranslator(input.locale);
  const vars = { inviter: input.inviterName, tenant: input.tenantName, email: input.email };
  const esc = (s: string) => escapeHtml(s);

  const subject = t("email.invite.subject", vars);
  const body = `
<p style="margin:0 0 14px;font-size:18px;font-weight:700">${esc(subject)}</p>
<p style="margin:0 0 14px">${esc(t("email.invite.body", vars))}</p>
<p style="margin:0 0 20px;color:${EMAIL_COLORS.muted}">${esc(t("email.invite.roleLine", { role: t(`role.${input.role}`) }))} · ${esc(t(`team.roleHelp.${input.role}`))}</p>
<p style="margin:0 0 20px">${button(inviteLoginUrl(input.email), t("email.invite.cta"))}</p>
<p style="margin:0;font-size:13px;color:${EMAIL_COLORS.muted}">${esc(t("email.invite.howto", vars))}</p>`;

  return {
    subject,
    html: emailLayout(input.locale, body, esc(t("email.invite.footer", vars))),
  };
}
