"use client";

import { useState } from "react";
import { getEvidenceSignedUrlAction } from "./actions";
import { createTranslator, type Locale } from "@/lib/i18n";

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

function isImage(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function EvidenceViewer({
  evidenceId,
  fileName,
  locale,
}: {
  evidenceId: string;
  fileName: string;
  locale: Locale;
}) {
  const t = createTranslator(locale);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleView() {
    setError(null);
    setPending(true);
    const result = await getEvidenceSignedUrlAction(evidenceId);
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    if (isImage(fileName)) {
      setImageUrl(result.url);
    } else {
      window.open(result.url, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div>
      <button type="button" className="btn btn-ghost" onClick={handleView} disabled={pending}>
        {pending ? "…" : t("detail.evidenceView")}
      </button>
      {error && (
        <span className="ef" style={{ color: "var(--overdue)", marginLeft: 10 }}>
          {error}
        </span>
      )}
      {imageUrl && (
        <div style={{ marginTop: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL, not a static asset next/image should optimise */}
          <img
            src={imageUrl}
            alt={fileName}
            style={{ maxHeight: 400, maxWidth: "100%", borderRadius: 8, display: "block" }}
          />
        </div>
      )}
    </div>
  );
}
