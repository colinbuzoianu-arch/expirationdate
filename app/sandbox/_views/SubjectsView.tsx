"use client";

// Mirror of app/dashboard/subjects: the register grouped by what each
// obligation is about, worst-first, each row opening the filtered register.

import { useSearchParams } from "next/navigation";
import type { SubjectType } from "@prisma/client";
import { SUBJECT_TYPE_ORDER } from "@/lib/data/subjects.constants";
import { deriveStatus, daysUntil } from "@/lib/domain/status";
import { formatDataDate } from "@/lib/i18n/dates";
import { plural } from "@/lib/i18n/plural";
import { useSandbox } from "@/lib/sandbox/store";
import { PageHeader } from "@/components/app/PageHeader";
import { SubjectList, subjectRegisterHref, type SubjectGroupVM } from "@/components/app/SubjectList";

export function SubjectsView() {
  const sp = useSearchParams();
  const { state, t, locale, href } = useSandbox();
  const q = sp.get("q")?.trim().toLocaleLowerCase() || undefined;
  const now = new Date();

  const groupsMap = new Map<string, { subjectType: SubjectType; label: string; count: number; next: Date }>();
  for (const o of state.obligations) {
    if (q && !o.subjectLabel.toLocaleLowerCase().includes(q)) continue;
    const key = `${o.subjectType}|${o.subjectLabel}`;
    const until = new Date(`${o.validUntil}T00:00:00Z`);
    const g = groupsMap.get(key);
    if (!g) groupsMap.set(key, { subjectType: o.subjectType, label: o.subjectLabel, count: 1, next: until });
    else {
      g.count += 1;
      if (until < g.next) g.next = until;
    }
  }
  const all = [...groupsMap.values()];

  const groups: SubjectGroupVM[] = SUBJECT_TYPE_ORDER.map((type) => ({
    subjectType: type,
    title: t(`subjects.group.${type}`),
    rows: all
      .filter((g) => g.subjectType === type)
      .sort((a, b) => a.next.getTime() - b.next.getTime() || a.label.localeCompare(b.label, locale))
      .map((g) => ({
        label: g.label,
        href: subjectRegisterHref(href("/register"), type, g.label),
        countLabel: plural(t, locale, "count.obligations", g.count),
        nextLabel: t("subjects.next", { date: formatDataDate(g.next, locale) }),
        status: deriveStatus(g.next, now, state.tenant.expiringSoonDays),
        days: daysUntil(g.next, now),
      })),
  })).filter((g) => g.rows.length > 0);

  return (
    <>
      <PageHeader
        title={t("subjects.title")}
        searchAction={href("/subjects")}
        searchPlaceholder={t("subjects.searchPlaceholder")}
        searchValue={sp.get("q") ?? undefined}
      />
      <p className="pg-intro">{t("subjects.intro")}</p>
      {groups.length === 0 ? (
        <section className="card">
          <p className="empty-filter">{q ? t("subjects.noMatch") : t("subjects.empty")}</p>
        </section>
      ) : (
        <SubjectList groups={groups} locale={locale} t={t} />
      )}
    </>
  );
}
