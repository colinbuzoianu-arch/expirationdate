"use client";

// A read-only field with a copy button — for the calendar subscription link,
// which people paste into "Add calendar → From URL". Labels come in as
// props: the strings are translated on the server.

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyField({
  value,
  label,
  copyLabel,
  copiedLabel,
}: {
  value: string;
  label: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (http, old browser): the field is selectable by hand.
    }
  }

  return (
    <div className="copy-field">
      <input
        type="text"
        readOnly
        value={value}
        aria-label={label}
        className="field-input mono"
        onFocus={(e) => e.currentTarget.select()}
      />
      <button type="button" className="btn btn-sm btn-ghost" onClick={copy} aria-live="polite">
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {copied ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}
