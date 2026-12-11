// The dark card at the top of "Today": the ring, one sentence, and three
// counters that link into the register already filtered.
//
// The sentence arrives as clauses rather than as finished text so the
// language file keeps control of the wording and this component keeps
// control of which words are tinted. A clause that would read "0 overdue"
// is passed as null by the caller and simply isn't there.

import type { ReactNode } from "react";
import Link from "next/link";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { TrendDirection } from "@/lib/domain/trend";
import { ComplianceRing } from "./ComplianceRing";

export interface BandCounter {
  value: number;
  label: string;
  href: string;
  tone: "valid" | "soon" | "overdue";
}

const DOT: Record<BandCounter["tone"], string> = {
  valid: "var(--signal-bright)",
  soon: "var(--soon)",
  overdue: "var(--overdue)",
};

export function StatusBand({
  valid,
  soon,
  overdue,
  percent,
  ringLabel,
  ringAria,
  overdueClause,
  soonClause,
  joiner,
  restClause,
  alertsLine,
  trend,
  counters,
}: {
  valid: number;
  soon: number;
  overdue: number;
  percent: number;
  ringLabel: string;
  ringAria: string;
  overdueClause: string | null;
  soonClause: string | null;
  joiner: string;
  restClause: string;
  alertsLine: string | null;
  /** "Față de 68% acum 30 de zile" — absent until there is a week of history. */
  trend?: { direction: TrendDirection; text: string } | null;
  counters: BandCounter[];
}) {
  const clauses: ReactNode[] = [];
  if (overdueClause) clauses.push(<span className="w-over" key="o">{overdueClause}</span>);
  if (soonClause) clauses.push(<span className="w-soon" key="s">{soonClause}</span>);

  return (
    <section className="band">
      <ComplianceRing
        valid={valid}
        soon={soon}
        overdue={overdue}
        percent={percent}
        label={ringLabel}
        ariaLabel={ringAria}
      />

      <div className="band-body">
        <p className="band-sentence">
          {clauses.length > 0 && (
            <>
              {clauses[0]}
              {clauses[1] && (
                <>
                  {joiner}
                  {clauses[1]}
                </>
              )}
              {". "}
            </>
          )}
          {restClause}
        </p>

        {trend && (
          <p className={`band-trend tr-${trend.direction}`}>
            {trend.direction === "up" ? (
              <TrendingUp size={16} strokeWidth={2} aria-hidden="true" />
            ) : trend.direction === "down" ? (
              <TrendingDown size={16} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Minus size={16} strokeWidth={2} aria-hidden="true" />
            )}
            {trend.text}
          </p>
        )}

        {alertsLine && <p className="band-alerts">{alertsLine}</p>}

        <div className="band-counts">
          {counters.map((counter) => (
            <Link key={counter.tone} href={counter.href} className="band-count">
              <span className="n">{counter.value}</span>
              <span className="l">
                <span className="dot" style={{ background: DOT[counter.tone] }} aria-hidden="true" />
                {counter.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
