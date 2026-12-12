"use client";

// The pack takes a few seconds to build (every evidence file is fetched), so
// the link says so while the browser waits for the download to start.

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

export function PackDownloadLink({ href, label, busyLabel }: { href: string; label: string; busyLabel: string }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const id = window.setTimeout(() => setBusy(false), 20_000);
    return () => window.clearTimeout(id);
  }, [busy]);
  return (
    <a href={href} className="btn insp-btn" aria-busy={busy} onClick={() => setBusy(true)}>
      <Download size={18} aria-hidden="true" />
      {busy ? busyLabel : label}
    </a>
  );
}
