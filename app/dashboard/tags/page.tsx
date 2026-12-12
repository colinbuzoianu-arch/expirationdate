// Printable QR inspection tags for equipment, places, substances and
// documents. Every role that can see the register can print them; the tag
// itself reveals only status and dates (see app/t/[token]).

import { requireCtx } from "@/lib/auth/session";
import { listTaggableObligations } from "@/lib/data/tags";
import { createTranslator } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";
import { tagPath, tagToken } from "@/lib/tags/token";
import { PageHeader } from "@/components/app/PageHeader";
import { TagSheet } from "@/components/app/TagSheet";
import { TagPicker } from "@/components/app/TagPicker";
import { PrintButton } from "@/components/app/PrintButton";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://getexpirationdate.com";

export default async function TagsPage({ searchParams }: { searchParams: { id?: string | string[] } }) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  const key = process.env.CRON_SECRET;

  const options = await listTaggableObligations(ctx);
  const asked = ([] as string[]).concat(searchParams.id ?? []);
  const selected = new Set(asked.length ? asked.filter((id) => options.some((o) => o.id === id)) : options.map((o) => o.id));
  const tags = key
    ? options
        .filter((o) => selected.has(o.id))
        .map((o) => ({ id: o.id, title: o.title, subjectLabel: o.subjectLabel, url: `${SITE_URL}${tagPath(tagToken(o.id, key))}` }))
    : [];

  return (
    <>
      <div className="no-print tags-head">
        <PageHeader
          title={t("tags.title")}
          searchPlaceholder=""
          actions={tags.length > 0 ? <PrintButton label={`${t("tags.print")} (${plural(t, ctx.locale, "tags.count", tags.length)})`} /> : undefined}
        />
        <p className="pg-intro">{t("tags.intro")}</p>
        <p className="no-health">{t("tags.personNote")} {t("tags.paper")}</p>
        {!key && <p className="alert-error">{t("tags.unavailable")}</p>}
        {options.length === 0 ? (
          <p className="empty-filter">{t("tags.none")}</p>
        ) : (
          <TagPicker locale={ctx.locale} options={options} selected={selected} action="/dashboard/tags" />
        )}
      </div>
      {tags.length > 0 && <TagSheet tags={tags} scanLabel={t("tags.label.scan")} tenantName={ctx.tenantName} />}
    </>
  );
}
