// The last few things that happened in this tenant — renewals, evidence,
// generated documents, alerts that went out. Read from the immutable audit
// log and the alert log; nothing here is a second source of truth.

import {
  Check,
  FileText,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  ScanLine,
  Trash2,
  Upload,
  Users,
  CalendarCheck,
  type LucideIcon,
} from "lucide-react";

import type { ActivityKind } from "@/lib/domain/activity";

export type ActivityIcon = ActivityKind;

const ICONS: Record<ActivityIcon, LucideIcon> = {
  renewed: RefreshCw,
  created: Plus,
  updated: Pencil,
  deleted: Trash2,
  evidence: Upload,
  extracted: ScanLine,
  document: FileText,
  alert: Mail,
  settings: Settings,
  team: Users,
  digest: CalendarCheck,
  other: Check,
};

const TONE: Record<ActivityIcon, string> = {
  renewed: "t-valid",
  created: "t-valid",
  updated: "t-neutral",
  deleted: "t-neutral",
  evidence: "t-valid",
  extracted: "t-neutral",
  document: "t-neutral",
  alert: "t-soon",
  settings: "t-neutral",
  team: "t-neutral",
  digest: "t-neutral",
  other: "t-neutral",
};

export interface ActivityItemVM {
  id: string;
  icon: ActivityIcon;
  text: string;
  at: string;
}

export function ActivityFeed({
  title,
  items,
  emptyNote,
}: {
  title: string;
  items: ActivityItemVM[];
  emptyNote: string;
}) {
  return (
    <section className="card">
      <div className="card-h">
        <h2>{title}</h2>
      </div>
      <div className="card-body">
        {items.length === 0 ? (
          <p className="act-meta">{emptyNote}</p>
        ) : (
          items.map((item) => {
            const Icon = ICONS[item.icon];
            return (
              <div className="feed-row" key={item.id}>
                <span className={`feed-ic ${TONE[item.icon]}`} aria-hidden="true">
                  <Icon size={15} strokeWidth={1.8} />
                </span>
                <span className="feed-tx">{item.text}</span>
                <span className="feed-at">{item.at}</span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
