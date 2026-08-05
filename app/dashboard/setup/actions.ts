"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { ForbiddenError } from "@/lib/errors";
import { friendlyMessage } from "@/lib/actions/errors";
import { matchCatalogue } from "@/lib/catalogue/matcher";
import { getCatalogue } from "@/lib/catalogue";
import { diffAgainstExisting } from "@/lib/catalogue/diff";
import { nextCycle } from "@/lib/domain/recurrence";
import { formatDate } from "@/lib/domain/format";
import { listCatalogueObligations, type CreateObligationInput } from "@/lib/data/obligations";
import { buildRegister } from "@/lib/data/setup";
import type { IntakeAnswers, ProposedObligation } from "@/lib/catalogue/types";
import { createTranslator } from "@/lib/i18n";

const intakeAnswersSchema = z.object({
  country: z.enum(["RO", "DE", "AT", "CH"]),
  industry: z.enum([
    "manufacturing_metal",
    "manufacturing_food",
    "manufacturing_wood",
    "manufacturing_chemical",
    "manufacturing_plastic",
    "manufacturing_general",
    "logistics_warehouse",
    "construction",
    "office_admin",
    "retail",
    "other",
  ]),
  headcount: z.number().int().min(1).max(9999),
  sites: z.number().int().min(1).max(99),
  has_lifting_equipment: z.boolean(),
  lifting_types: z.array(z.enum(["overhead_crane", "gantry_crane", "forklift", "elevator", "platform", "hoist"])),
  has_pressure_vessels: z.boolean(),
  has_chemicals: z.boolean(),
  has_work_at_height: z.boolean(),
  has_electrical_installations: z.boolean(),
});

export interface PreviewResult {
  proposals: (ProposedObligation & { defaultValidUntil: string | null })[];
  alreadyPresentCount: number;
}

/**
 * Preview only — never writes. Returns the net-new proposals (a re-run
 * shows only what's not already in the register) with a sensible default
 * validUntil precomputed for the review UI: now + recurrence for recurring
 * entries, null (must be filled in) for one-offs.
 */
export async function previewRegisterAction(
  payload: unknown
): Promise<{ ok: true; data: PreviewResult } | { ok: false; error: string }> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  if (!hasPermission(ctx, "obligation.create")) {
    return { ok: false, error: friendlyMessage(new ForbiddenError(), ctx.locale) };
  }

  const parsed = intakeAnswersSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: t("error.validation") };
  }

  const answers = parsed.data;
  const catalogue = getCatalogue(answers.country);
  const allProposals = matchCatalogue(answers, catalogue);

  const existing = ctx.isDemo ? [] : await listCatalogueObligations(ctx);
  const { proposed, alreadyPresent } = diffAgainstExisting(allProposals, existing);

  const now = new Date();
  const proposals = proposed.map((p) => ({
    ...p,
    defaultValidUntil: p.recurrence ? formatDate(nextCycle(now, p.recurrence)) : null,
  }));

  return { ok: true, data: { proposals, alreadyPresentCount: alreadyPresent.length } };
}

const selectionSchema = z.object({
  catalogueId: z.string().min(1),
  subjectLabel: z.string().min(1),
  checked: z.boolean(),
  title: z.string().trim().min(1).max(200),
  area: z.string().trim().max(100).optional(),
  validUntil: z.string().optional(),
});

const confirmSchema = z.object({
  answers: intakeAnswersSchema,
  selections: z.array(selectionSchema),
});

/**
 * The confirm step. Deliberately re-derives the canonical proposal list
 * server-side from `answers` (matchCatalogue is a pure function — same
 * inputs, same outputs) rather than trusting type/subjectType/recurrence
 * sent back from the client: the client only gets to say which rows are
 * checked and what title/area/validUntil were edited to. That's what keeps
 * the "the model never invents a legal reference" promise true even against
 * a tampered request — the ObligationType and recurrence always come from
 * the catalogue, never from the payload.
 */
export async function confirmRegisterAction(
  payload: unknown
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  if (!hasPermission(ctx, "obligation.create")) {
    return { ok: false, error: friendlyMessage(new ForbiddenError(), ctx.locale) };
  }

  const parsed = confirmSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: t("error.validation") };
  }

  const { answers, selections } = parsed.data;
  const catalogue = getCatalogue(answers.country);
  const canonical = matchCatalogue(answers, catalogue);
  const canonicalByKey = new Map(canonical.map((p) => [`${p.catalogueId}::${p.subjectLabel}`, p]));

  const inputs: CreateObligationInput[] = [];

  for (const sel of selections) {
    if (!sel.checked) continue;

    const proposal = canonicalByKey.get(`${sel.catalogueId}::${sel.subjectLabel}`);
    if (!proposal) continue; // doesn't match a real catalogue proposal for these answers — ignore, fail closed

    if (!sel.validUntil) {
      return { ok: false, error: t("setup.error.missingDate") };
    }

    inputs.push({
      type: proposal.type,
      subjectType: proposal.subjectType,
      subjectLabel: proposal.subjectLabel,
      title: sel.title,
      area: sel.area || proposal.suggestedArea || null,
      validUntil: new Date(sel.validUntil),
      recurrence: proposal.recurrence,
      catalogueId: proposal.catalogueId,
    });
  }

  if (inputs.length === 0) {
    return { ok: false, error: t("setup.error.nothingSelected") };
  }

  try {
    const created = await buildRegister(ctx, answers, inputs);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/setup");
    return { ok: true, count: created.length };
  } catch (err) {
    return { ok: false, error: friendlyMessage(err, ctx.locale) };
  }
}
