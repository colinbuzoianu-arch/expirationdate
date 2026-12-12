// A faithful-enough picture of the daily channel post, built from the same
// ChannelDigest the real message is, so a manager sees what the team will
// see before connecting anything. Shared by settings and the sandbox.

import { TagGlyph } from "@/components/TagGlyph";
import type { ChannelDigest } from "@/lib/channels/message";

export function ChannelPreview({ digest, title }: { digest: ChannelDigest; title: string }) {
  return (
    <figure className="chan-preview">
      <figcaption>{title}</figcaption>
      <div className="chan-msg">
        <div className="chan-avatar" aria-hidden="true">
          <TagGlyph color="#fff" className="chan-glyph" />
        </div>
        <div className="chan-card">
          <div className="chan-from">GED</div>
          <div className="chan-heading">{digest.heading}</div>
          {digest.note && <p className="chan-note">{digest.note}</p>}
          {digest.groups.map((g) => (
            <div key={g.group} className={`chan-group chan-${g.group}`}>
              <div className="chan-label">{g.label}</div>
              <ul>
                {g.lines.map((l) => (
                  <li key={l.url + l.text}>{l.text}</li>
                ))}
              </ul>
              {g.more && <div className="chan-more">{g.more}</div>}
            </div>
          ))}
          <div className="chan-open">{digest.openLabel}</div>
          <div className="chan-foot">{digest.footer}</div>
        </div>
      </div>
    </figure>
  );
}
