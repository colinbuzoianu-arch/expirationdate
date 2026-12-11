// The subjects page body: one card per subject type (people, equipment,
// sites, chemicals, documents), one row per subject with its obligation
// count, the soonest date and the status that date gives it. Each row opens
// the register filtered to exactly that subject.

import Link from "next/link";
import type { SubjectType } from "@prisma/client";
import { Building2, FileText, FlaskConical, User, Wrench, type LucideIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { Status } from "@/lib/domain/status";
import { StatusChip, type Translate } from "./StatusChip";

const SUBJECT_ICON: Record<SubjectType, LucideIcon> = {
  PERSON: User,
  ASSET: Wrench,
  SITE: Building2,
  CHEMICAL: FlaskConical,
  DOCUMENT: FileText,
};

const TILE: Record<Status, string> = { overdue: "t-over", soon: "t-soon", valid: "t-valid" };

/** The register, filtered to exactly one subject — what every row links to. */
export function subjectRegisterHref(base: string, subjectType: SubjectType, label: string): string {
  const params = new URLSearchParams({ subjectType, subject: label });
  return `${base}?${params.toString()}`;
}

export interface SubjectRowVM {
  label: string;
  href: string;
  countLabel: string;
  nextLabel: string;
  status: Status;
  days: number;
}

export interface SubjectGroupVM {
  subjectType: SubjectType;
  title: string;
  rows: SubjectRowVM[];
}

export function SubjectList({
  groups,
  locale,
  t,
}: {
  groups: SubjectGroupVM[];
  locale: Locale;
  t: Translate;
}) {
  return (
    <>
      {groups.map((g) => {
        const Icon = SUBJECT_ICON[g.subjectType];
        return (
          <section key={g.subjectType} className="card">
            <div className="card-h">
              <h2 className="subj-h">
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                {g.title}
              </h2>
              <span className="meta">{g.rows.length}</span>
            </div>
            <ul className="subj-list">
              {g.rows.map((r) => (
                <li key={r.label}>
                  <Link href={r.href} className="subj-row">
                    <span className={`tile sm ${TILE[r.status]}`} aria-hidden="true">
                      <Icon size={16} strokeWidth={1.8} />
                    </span>
                    <span className="subj-who">
                      <span className="subj-nm">{r.label}</span>
                      <span className="subj-sub">
                        {r.countLabel} · {r.nextLabel}
                      </span>
                    </span>
                    <StatusChip status={r.status} days={r.days} locale={locale} t={t} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
