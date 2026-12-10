"use server";

import { z } from "zod";
import { ObligationType, SubjectType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import {
  createObligation,
  updateObligation,
  renewObligation,
  type CreateObligationInput,
} from "@/lib/data/obligations";
import { ValidationError } from "@/lib/errors";
import { handleActionError } from "@/lib/actions/errors";
import { createTranslator, type Locale } from "@/lib/i18n";

const obligationFormSchema = z.object({
  type: z.nativeEnum(ObligationType),
  subjectType: z.nativeEnum(SubjectType),
  subjectLabel: z.string().trim().min(1, "Subject is required").max(200),
  title: z.string().trim().min(1, "Title is required").max(200),
  area: z.string().trim().max(100).optional(),
  siteId: z.string().trim().optional(),
  issuedOn: z.string().trim().optional(),
  validFrom: z.string().trim().optional(),
  validUntil: z.string().trim().min(1, "Valid until is required"),
  recurrence: z.string().trim().optional(),
  ownerId: z.string().trim().optional(),
});

function field(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v : "";
}

function readObligationForm(formData: FormData, locale: Locale): CreateObligationInput {
  const t = createTranslator(locale);
  const raw = {
    type: field(formData, "type"),
    subjectType: field(formData, "subjectType"),
    subjectLabel: field(formData, "subjectLabel"),
    title: field(formData, "title"),
    area: field(formData, "area"),
    siteId: field(formData, "siteId"),
    issuedOn: field(formData, "issuedOn"),
    validFrom: field(formData, "validFrom"),
    validUntil: field(formData, "validUntil"),
    recurrence: field(formData, "recurrence"),
    ownerId: field(formData, "ownerId"),
  };

  const parsed = obligationFormSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? t("error.validation"));
  }

  const v = parsed.data;
  return {
    type: v.type,
    subjectType: v.subjectType,
    subjectLabel: v.subjectLabel,
    title: v.title,
    area: v.area ? v.area : null,
    siteId: v.siteId ? v.siteId : null,
    issuedOn: v.issuedOn ? new Date(v.issuedOn) : null,
    validFrom: v.validFrom ? new Date(v.validFrom) : null,
    validUntil: new Date(v.validUntil),
    recurrence: v.recurrence ? v.recurrence : null,
    ownerId: v.ownerId ? v.ownerId : null,
  };
}

export async function createObligationAction(formData: FormData) {
  const ctx = await requireCtx();
  let created: { id: string } | undefined;

  try {
    const input = readObligationForm(formData, ctx.locale);
    created = await createObligation(ctx, input);
  } catch (err) {
    handleActionError(err, "/dashboard/new", ctx.locale);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/register");
  redirect(`/dashboard/obligations/${created.id}`);
}

export async function updateObligationAction(id: string, formData: FormData) {
  const ctx = await requireCtx();

  try {
    const input = readObligationForm(formData, ctx.locale);
    await updateObligation(ctx, id, input);
  } catch (err) {
    handleActionError(err, `/dashboard/obligations/${id}/edit`, ctx.locale);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/register");
  revalidatePath(`/dashboard/obligations/${id}`);
  redirect(`/dashboard/obligations/${id}`);
}

/**
 * Renewing from the "needs action" list should leave you on the list, not
 * on the obligation you just dealt with. returnTo says where; it is only
 * honoured for paths inside /dashboard, so a crafted form cannot turn this
 * into an open redirect.
 */
function safeReturnTo(value: string): string | null {
  return value.startsWith("/dashboard") && !value.startsWith("//") ? value : null;
}

export async function renewObligationAction(id: string, formData: FormData) {
  const ctx = await requireCtx();
  const explicit = field(formData, "explicitValidUntil");
  const returnTo = safeReturnTo(field(formData, "returnTo"));

  try {
    await renewObligation(ctx, id, explicit ? new Date(explicit) : undefined);
  } catch (err) {
    handleActionError(err, `/dashboard/obligations/${id}`, ctx.locale);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/register");
  revalidatePath(`/dashboard/obligations/${id}`);
  redirect(returnTo ?? `/dashboard/obligations/${id}`);
}
