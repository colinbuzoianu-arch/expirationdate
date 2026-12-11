"use server";

import { z } from "zod";
import type { Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { ensureAuthUser } from "@/lib/auth/invite";
import {
  addMember,
  findUserIdByEmail,
  getTeamMember,
  normalizeEmail,
  removeMember,
  updateMemberRole,
} from "@/lib/data/members";
import { DemoReadOnlyError, ValidationError } from "@/lib/errors";
import { handleActionError } from "@/lib/actions/errors";
import { sendEmail } from "@/lib/email/send";
import { inviteEmail, inviteLoginUrl } from "@/lib/email/invite";
import { createTranslator } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";
import type { Ctx } from "@/lib/auth/ctx";

const TEAM_PATH = "/dashboard/team";
const ROLES = ["ADMIN", "MANAGER", "VIEWER"] as const;
const roleSchema = z.enum(ROLES);

function done(notice: string): never {
  revalidatePath(TEAM_PATH);
  redirect(`${TEAM_PATH}?notice=${encodeURIComponent(notice)}`);
}

/** Sends the invitation; false (never a throw) when SMTP is down — the membership already exists by then. */
async function trySendInvite(ctx: Ctx, email: string, role: Role): Promise<boolean> {
  try {
    const { subject, html } = inviteEmail({
      locale: ctx.locale,
      email,
      tenantName: ctx.tenantName,
      inviterName: ctx.userName ?? ctx.userEmail,
      role,
    });
    await sendEmail(email, subject, html);
    return true;
  } catch (err) {
    console.error(`Invitation email to ${email} failed:`, err);
    return false;
  }
}

export async function inviteMemberAction(formData: FormData) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  let notice = "";

  try {
    // Checked up front, before any auth account is created: the data layer
    // would refuse the membership anyway, but not before we'd made a login
    // for someone the caller had no right to invite.
    if (ctx.isDemo) throw new DemoReadOnlyError(t("error.demoReadOnly"));
    can(ctx, "member.manage");

    const parsed = z
      .object({ email: z.string().trim().email().max(200), role: roleSchema })
      .safeParse({ email: formData.get("email"), role: formData.get("role") });
    if (!parsed.success) throw new ValidationError(t("team.error.email"));

    const email = normalizeEmail(parsed.data.email);
    const role = parsed.data.role;

    let userId = await findUserIdByEmail(email);
    if (!userId) {
      try {
        userId = await ensureAuthUser(email);
      } catch (err) {
        console.error(`Creating the auth account for ${email} failed:`, err);
        throw new ValidationError(t("team.error.inviteFailed"));
      }
    }

    await addMember(ctx, { userId, email, role });

    const sent = await trySendInvite(ctx, email, role);
    notice = sent
      ? t("team.flash.invited", { email })
      : t("team.flash.invitedNoEmail", { email, url: inviteLoginUrl(email) });
  } catch (err) {
    handleActionError(err, TEAM_PATH, ctx.locale);
  }

  done(notice);
}

export async function resendInviteAction(formData: FormData) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  let notice = "";

  try {
    if (ctx.isDemo) throw new DemoReadOnlyError(t("error.demoReadOnly"));
    const member = await getTeamMember(ctx, String(formData.get("userId") ?? ""));
    const sent = await trySendInvite(ctx, member.email, member.role);
    notice = sent
      ? t("team.flash.invited", { email: member.email })
      : t("team.flash.invitedNoEmail", { email: member.email, url: inviteLoginUrl(member.email) });
  } catch (err) {
    handleActionError(err, TEAM_PATH, ctx.locale);
  }

  done(notice);
}

export async function changeRoleAction(formData: FormData) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  try {
    const role = roleSchema.safeParse(formData.get("role"));
    if (!role.success) throw new ValidationError(t("error.validation"));
    await updateMemberRole(ctx, String(formData.get("userId") ?? ""), role.data);
  } catch (err) {
    handleActionError(err, TEAM_PATH, ctx.locale);
  }

  done(t("team.flash.roleChanged"));
}

export async function removeMemberAction(formData: FormData) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  let notice = "";

  try {
    const { email, unassigned } = await removeMember(ctx, String(formData.get("userId") ?? ""));
    notice = t("team.flash.removed", { email });
    if (unassigned > 0) notice += " " + plural(t, ctx.locale, "team.flash.unassigned", unassigned);
  } catch (err) {
    handleActionError(err, TEAM_PATH, ctx.locale);
  }

  done(notice);
}
