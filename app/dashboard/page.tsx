"use client";

import { useState } from "react";
import Link from "next/link";
import { TagGlyph } from "@/components/TagGlyph";
import { obligations, counts, type Status } from "@/lib/mockData";

const CATEGORIES = [
  "All",
  "Training",
  "Equipment",
  "PPE",
  "Chemicals",
  "Permits",
] as const;

const pillClass: Record<Status, string> = {
  valid: "pill p-ok",
  soon: "pill p-soon",
  overdue: "pill p-over",
};

export default function DashboardPage() {
  const [active, setActive] = useState<(typeof CATEGORIES)[number]>("All");

  const rows =
    active === "All"
      ? obligations
      : obligations.filter((o) => o.category === active);

  return (
    <div className="dash">
      <div className="wrap">
        <div className="dash-head">
          <div className="dash-title">
            <TagGlyph />
            Compliance radar
          </div>
          <Link href="/" className="dash-back">
            ← Back to site
          </Link>
        </div>

        <div className="appwin">
          <div className="appbar">
            <span className="dots">
              <i></i>
              <i></i>
              <i></i>
            </span>
            <span className="url">app.getexpirationdate.com/site-a</span>
            <span className="who">EHS Manager · Site A</span>
          </div>
          <div className="appbody">
            <div className="stats">
              <div className="stat v">
                <div className="num">{counts.valid}</div>
                <div className="lab">Valid — comfortably ahead</div>
              </div>
              <div className="stat s">
                <div className="num">{counts.soon}</div>
                <div className="lab">Expiring in the next 60 days</div>
              </div>
              <div className="stat o">
                <div className="num">{counts.overdue}</div>
                <div className="lab">Overdue — act now</div>
              </div>
            </div>

            <div className="tabrow">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  className={"tab" + (c === active ? " on" : "")}
                  onClick={() => setActive(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="trow head">
              <span>Obligation</span>
              <span className="cell">Area</span>
              <span className="cell">Valid until</span>
              <span>Status</span>
            </div>

            {rows.map((o) => (
              <div className="trow" key={o.id}>
                <span>
                  <span className="on-nm">{o.name}</span>
                  <br />
                  <span className="on-sub">{o.sub}</span>
                </span>
                <span className="cell">{o.area}</span>
                <span className="cell dt">{o.validUntil}</span>
                <span className={pillClass[o.status]}>{o.note}</span>
              </div>
            ))}

            {rows.length === 0 && (
              <p style={{ padding: "20px 6px", color: "var(--muted)" }}>
                No obligations in this category yet.
              </p>
            )}
          </div>
        </div>

        <p
          style={{
            marginTop: 20,
            fontSize: 13,
            color: "var(--muted)",
            fontFamily: "IBM Plex Mono, monospace",
          }}
        >
          Demo data. Wire Prisma + Supabase and replace lib/mockData.ts with
          tenant-scoped queries.
        </p>
      </div>
    </div>
  );
}
