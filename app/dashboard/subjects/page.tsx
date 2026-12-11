// "Pe subiecte" — everything that belongs to one person, machine or place,
// together. It is what an inspector asks for first ("show me forklift 3"),
// and what a site manager checks before a new hire starts work.

import { requireCtx } from "@/lib/auth/session";
import { listSubjects, SUBJECT_TYPE_ORDER } from "@/lib/data/subjects";
import { createTranslator } from "@/lib/i18n";
import { formatDataDate } from "@/lib/i18n/dates";
import { plural } from "@/lib/i18n/plural";
import { PageHeader } from "@/components/app/PageHeader";
import {
  SubjectList,
  subjectRegisterHref,
  type SubjectGroupVM,
} from "@/components/app/SubjectList";

export const dynamic = "force-dynamic";

export default async function SubjectsPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const ctx = await requireCtx();
  const t = createTranslator(ctx.locale);
  const q = searchParams.q?.trim() || undefined;

  const subjects = await listSubjects(ctx, q);

  const groups: SubjectGroupVM[] = SUBJECT_TYPE_ORDER.map((type) => ({
    subjectType: type,
    title: t(`subjects.group.${type}`),
    rows: subjects
      .filter((s) => s.subjectType === type)
      .map((s) => ({
        label: s.label,
        href: subjectRegisterHref("/dashboard/register", type, s.label),
        countLabel: plural(t, ctx.locale, "count.obligations", s.count),
        nextLabel: t("subjects.next", { date: formatDataDate(s.nextDate, ctx.locale) }),
        status: s.status,
        days: s.days,
      })),
  })).filter((g) => g.rows.length > 0);

  return (
    <>
      <PageHeader
        title={t("subjects.title")}
        searchAction="/dashboard/subjects"
        searchPlaceholder={t("subjects.searchPlaceholder")}
        searchValue={q}
      />
      <p className="pg-intro">{t("subjects.intro")}</p>

      {groups.length === 0 ? (
        <section className="card">
          <p className="empty-filter">{q ? t("subjects.noMatch") : t("subjects.empty")}</p>
        </section>
      ) : (
        <SubjectList groups={groups} locale={ctx.locale} t={t} />
      )}
    </>
  );
}
