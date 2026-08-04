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
import { AppError, DemoReadOnlyError, ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { t } from "@/lib/i18n/app.en";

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

function readObligationForm(formData: FormData): CreateObligationInput {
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

function messageFor(err: unknown): string {
  if (err instanceof DemoReadOnlyError) return t("error.demoReadOnly");
  if (err instanceof ForbiddenError) return t("error.forbidden");
  if (err instanceof NotFoundError) return t("error.notFound");
  if (err instanceof ValidationError) return err.message;
  return t("error.generic");
}

/**
 * Only known AppError subclasses redirect to a friendly inline message —
 * anything else (including Next's own internal redirect() signal, which
 * this function must never intercept) is rethrown so the framework and any
 * real error boundary still see it.
 */
function handleActionError(err: unknown, backTo: string): never {
  if (err instanceof AppError) {
    redirect(`${backTo}?error=${encodeURIComponent(messageFor(err))}`);
  }
  throw err;
}

export async function createObligationAction(formData: FormData) {
  const ctx = await requireCtx();
  let created: { id: string } | undefined;

  try {
    const input = readObligationForm(formData);
    created = await createObligation(ctx, input);
  } catch (err) {
    handleActionError(err, "/dashboard/new");
  }

  revalidatePath("/dashboard");
  redirect(`/dashboard/obligations/${created.id}`);
}

export async function updateObligationAction(id: string, formData: FormData) {
  const ctx = await requireCtx();

  try {
    const input = readObligationForm(formData);
    await updateObligation(ctx, id, input);
  } catch (err) {
    handleActionError(err, `/dashboard/obligations/${id}/edit`);
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/obligations/${id}`);
  redirect(`/dashboard/obligations/${id}`);
}

export async function renewObligationAction(id: string, formData: FormData) {
  const ctx = await requireCtx();
  const explicit = field(formData, "explicitValidUntil");

  try {
    await renewObligation(ctx, id, explicit ? new Date(explicit) : undefined);
  } catch (err) {
    handleActionError(err, `/dashboard/obligations/${id}`);
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/obligations/${id}`);
  redirect(`/dashboard/obligations/${id}`);
}
