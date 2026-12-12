// A printable A4 sheet of QR inspection tags: 3 × 8 labels of 70 × 37 mm
// (Avery 3474 and equivalents). Shared by /dashboard/tags and the sandbox.
// The printed tag carries no date on purpose — a printed date goes stale at
// the next renewal; the QR always opens the live status.

import { TagGlyph } from "@/components/TagGlyph";
import { QrCode } from "./QrCode";

export interface TagVM {
  id: string;
  title: string;
  subjectLabel: string;
  url: string;
}

export const TAGS_PER_SHEET = 24;

export function TagSheet({ tags, scanLabel, tenantName }: { tags: TagVM[]; scanLabel: string; tenantName: string }) {
  const sheets: TagVM[][] = [];
  for (let i = 0; i < tags.length; i += TAGS_PER_SHEET) sheets.push(tags.slice(i, i + TAGS_PER_SHEET));
  return (
    <div className="tag-sheets">
      {sheets.map((sheet, i) => (
        <div className="tag-sheet" key={i}>
          {sheet.map((tag) => (
            <div className="qr-tag" key={tag.id}>
              <div className="qr-tag-text">
                <div className="qr-tag-brand">
                  <TagGlyph className="qr-tag-glyph" />
                  <span>GED</span>
                  <span className="qr-tag-tenant">{tenantName}</span>
                </div>
                <div className="qr-tag-title">{tag.title}</div>
                <div className="qr-tag-subject">{tag.subjectLabel}</div>
                <div className="qr-tag-scan">{scanLabel} →</div>
              </div>
              <QrCode value={tag.url} className="qr-tag-code" title={tag.title} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
