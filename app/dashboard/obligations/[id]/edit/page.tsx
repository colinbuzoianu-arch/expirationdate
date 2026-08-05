import { notFound } from "next/navigation";
import { requireCtx } from "@/lib/auth/session";
import { getObligation } from "@/lib/data/obligations";
import { listSites } from "@/lib/data/sites";
import { listMembers } from "@/lib/data/tenants";
import { NotFoundError } from "@/lib/errors";
import { formatDate } from "@/lib/domain/format";
import { updateObligationAction } from "@/app/dashboard/actions";
import { ObligationForm } from "@/app/dashboard/ObligationForm";
import { createTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function EditObligationPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);

  let obligation;
  try {
    obligation = await getObligation(ctx, params.id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }

  const [sites, members] = await Promise.all([listSites(ctx), listMembers(ctx)]);

  return (
    <div>
      <div className="detail-head">
        <div>
          <h1>{t("form.editTitle")}</h1>
        </div>
      </div>
      <ObligationForm
        action={updateObligationAction.bind(null, obligation.id)}
        sites={sites}
        members={members}
        errorMessage={searchParams.error}
        submitLabel={t("form.submitSave")}
        cancelHref={`/dashboard/obligations/${obligation.id}`}
        defaults={{
          type: obligation.type,
          subjectType: obligation.subjectType,
          subjectLabel: obligation.subjectLabel,
          title: obligation.title,
          area: obligation.area ?? "",
          siteId: obligation.siteId ?? "",
          issuedOn: obligation.issuedOn ? formatDate(obligation.issuedOn) : "",
          validFrom: obligation.validFrom ? formatDate(obligation.validFrom) : "",
          validUntil: formatDate(obligation.validUntil),
          recurrence: obligation.recurrence ?? "",
          ownerId: obligation.ownerId ?? "",
        }}
        locale={ctx.locale}
      />
    </div>
  );
}
