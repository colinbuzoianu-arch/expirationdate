"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { evidencePath } from "@/lib/storage/paths";
import { createEvidenceAction } from "./actions";
import { createTranslator, type Locale } from "@/lib/i18n";

const MAX_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
const ACCEPTED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
const EVIDENCE_BUCKET = "evidence";

async function sha256Hex(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hasAcceptedExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function EvidenceUpload({
  tenantId,
  obligationId,
  locale,
}: {
  tenantId: string;
  obligationId: string;
  locale: Locale;
}) {
  const t = createTranslator(locale);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!hasAcceptedExtension(file.name)) {
      setError(t("detail.evidenceUnsupported"));
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError(t("detail.evidenceTooLarge"));
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setPending(true);
    try {
      const sha256 = await sha256Hex(file);
      const fileId = crypto.randomUUID();
      const storagePath = evidencePath(tenantId, obligationId, fileId, file.name);

      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(EVIDENCE_BUCKET)
        .upload(storagePath, file, { contentType: file.type || undefined });

      if (uploadError) {
        setError(t("detail.evidenceUploadFailed"));
        return;
      }

      const result = await createEvidenceAction(obligationId, {
        fileName: file.name,
        storagePath,
        sha256,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.refresh();
    } finally {
      setPending(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div style={{ marginTop: 12 }}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS.join(",")}
        onChange={handleFileChange}
        disabled={pending}
        id="evidence-file-input"
        style={{ display: "none" }}
      />
      <label
        htmlFor="evidence-file-input"
        className="btn btn-ghost"
        style={{ cursor: pending ? "wait" : "pointer" }}
      >
        {pending ? t("detail.evidenceUploading") : t("detail.evidenceUploadButton")}
      </label>
      <p className="no-health">{t("evidence.noHealthData")}</p>
      {error && (
        <p className="alert-error" style={{ marginTop: 10 }}>
          {error}
        </p>
      )}
    </div>
  );
}
