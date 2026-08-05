"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { updateTenantSettings, type UpdateTenantSettingsInput } from "@/lib/data/tenants";
import { ValidationError } from "@/lib/errors";
import { handleActionError } from "@/lib/actions/errors";
import { createTranslator, type Locale } from "@/lib/i18n";

const settingsFormSchema = z.object({
  alertsEnabled: z.boolean(),
  alertRecipient: z.string().trim().max(200).email().optional().or(z.literal("")),
});

function readSettingsForm(formData: FormData, locale: Locale): UpdateTenantSettingsInput {
  const t = createTranslator(locale);
  const raw = {
    alertsEnabled: formData.get("alertsEnabled") === "on",
    alertRecipient: String(formData.get("alertRecipient") ?? "").trim(),
  };

  const parsed = settingsFormSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? t("error.validation"));
  }

  return {
    alertsEnabled: parsed.data.alertsEnabled,
    alertRecipient: parsed.data.alertRecipient ? parsed.data.alertRecipient : null,
  };
}

export async function updateSettingsAction(formData: FormData) {
  const ctx = await requireCtx();

  try {
    const input = readSettingsForm(formData, ctx.locale);
    await updateTenantSettings(ctx, input);
  } catch (err) {
    handleActionError(err, "/dashboard/settings", ctx.locale);
  }

  revalidatePath("/dashboard/settings");
  redirect("/dashboard/settings");
}
