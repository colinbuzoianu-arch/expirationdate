// The next quarter as thirteen weekly columns: one small block per
// obligation expiring that week. Red for what's already overdue (it lands in
// this week — it still needs doing), amber inside the tenant's
// expiring-soon threshold, grey beyond it. Pure arithmetic from validUntil
// (lib/domain/today.ts), no snapshots, no new tables.

import type { WeekBucket } from "@/lib/domain/today";

export function HorizonStrip({
  title,
  buckets,
  monthLabels,
  note,
  emptyNote,
}: {
  title: string;
  buckets: WeekBucket[];
  /** One per bucket; null where the month label would repeat. */
  monthLabels: (string | null)[];
  note: string | null;
  emptyNote: string;
}) {
  const total = buckets.reduce((sum, b) => sum + b.total, 0);

  return (
    <section className="card">
      <div className="card-h">
        <h2>{title}</h2>
      </div>
      <div className="card-body">
        <div className="strip-bars">
          {buckets.map((bucket) => (
            <div className="strip-col" key={bucket.index}>
              {bucket.total === 0 ? (
                <span className="strip-none" />
              ) : (
                <>
                  {Array.from({ length: bucket.later }, (_, i) => (
                    <span className="strip-b b-later" key={`l${i}`} />
                  ))}
                  {Array.from({ length: bucket.soon }, (_, i) => (
                    <span className="strip-b b-soon" key={`s${i}`} />
                  ))}
                  {Array.from({ length: bucket.overdue }, (_, i) => (
                    <span className="strip-b b-over" key={`o${i}`} />
                  ))}
                </>
              )}
            </div>
          ))}
        </div>
        <div className="strip-months" aria-hidden="true">
          {monthLabels.map((label, i) => (
            <span key={i}>{label ?? ""}</span>
          ))}
        </div>
        {(total === 0 || note) && (
          <p className="strip-note">{total === 0 ? emptyNote : note}</p>
        )}
      </div>
    </section>
  );
}
