import { requireCtx } from "@/lib/auth/session";
import { listSites } from "@/lib/data/sites";
import { listMembers } from "@/lib/data/tenants";
import { createObligationAction } from "@/app/dashboard/actions";
import { ObligationForm } from "@/app/dashboard/ObligationForm";
import { createTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function NewObligationPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  const [sites, members] = await Promise.all([listSites(ctx), listMembers(ctx)]);

  return (
    <div>
      <div className="detail-head">
        <div>
          <h1>{t("form.newTitle")}</h1>
        </div>
      </div>
      <ObligationForm
        action={createObligationAction}
        sites={sites}
        members={members}
        errorMessage={searchParams.error}
        submitLabel={t("form.submitCreate")}
        cancelHref="/dashboard/register"
        locale={ctx.locale}
      />
    </div>
  );
}
