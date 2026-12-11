"use client";

// Bulk actions on the register. The row checkboxes are rendered by
// RegisterRows (server-side) and tagged data-bulk="<group>"; this component
// finds them in the DOM, keeps the selection, and offers three actions once
// something is ticked: renew, assign to someone, attach one file to all.
//
// The table (desk) and the cards (phone) both carry a checkbox for the same
// row, so ticking one mirrors it onto its twin and the selection is counted
// by obligation id, never by checkbox.

import { useCallback, useEffect, useRef, useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Paperclip, RefreshCw, UserCheck, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sharedEvidencePath } from "@/lib/storage/paths";
import { createTranslator, type Locale } from "@/lib/i18n";
import type { BulkResult } from "@/app/dashboard/register/actions";

const MAX_SIZE_BYTES = 20 * 1024 * 1024; // same limit as a single upload
const ACCEPTED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
const EVIDENCE_BUCKET = "evidence";

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface BulkMember {
  id: string;
  label: string;
}

export function BulkBar({
  group,
  locale,
  tenantId,
  members,
  actions,
  attachFile,
}: {
  group: string;
  locale: Locale;
  tenantId: string;
  members: BulkMember[];
  actions: {
    renew: (ids: string[]) => Promise<BulkResult>;
    reassign: (ids: string[], ownerId: string | null) => Promise<BulkResult>;
    attach: (
      ids: string[],
      input: { fileName: string; storagePath: string; sha256: string }
    ) => Promise<BulkResult>;
  };
  /**
   * Replaces the upload-then-attach path entirely — the sandbox, which has no
   * storage and records only the file's name. The product never passes it.
   */
  attachFile?: (ids: string[], file: File) => Promise<BulkResult>;
}) {
  const t = createTranslator(locale);
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [owner, setOwner] = useState("");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const boxes = useCallback(
    () => Array.from(document.querySelectorAll<HTMLInputElement>(`input[data-bulk="${group}"]`)),
    [group]
  );

  const recount = useCallback(() => {
    const all = boxes();
    setTotal(new Set(all.map((b) => b.value)).size);
    setSelected([...new Set(all.filter((b) => b.checked).map((b) => b.value))]);
  }, [boxes]);

  useEffect(() => {
    function onChange(e: Event) {
      const target = e.target as HTMLInputElement | null;
      if (!target || target.dataset.bulk !== group) return;
      for (const twin of boxes()) if (twin.value === target.value) twin.checked = target.checked;
      recount();
    }
    document.addEventListener("change", onChange);
    recount();
    return () => document.removeEventListener("change", onChange);
  }, [group, boxes, recount]);

  function setAll(checked: boolean) {
    for (const b of boxes()) b.checked = checked;
    recount();
  }

  function finish(result: BulkResult) {
    if (result.ok) {
      setMessage({ kind: "ok", text: result.message });
      setAll(false);
      router.refresh();
    } else {
      setMessage({ kind: "error", text: result.error });
    }
  }

  function run(action: () => Promise<BulkResult>) {
    setMessage(null);
    startTransition(async () => finish(await action()));
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    setMessage(null);

    const lower = file.name.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setMessage({ kind: "error", text: t("detail.evidenceUnsupported") });
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setMessage({ kind: "error", text: t("detail.evidenceTooLarge") });
      return;
    }

    if (attachFile) {
      const ids = selected;
      run(() => attachFile(ids, file));
      return;
    }

    setUploading(true);
    try {
      // Uploaded ONCE, to the tenant's shared folder, then referenced by one
      // Evidence row per selected obligation.
      const sha256 = await sha256Hex(file);
      const storagePath = sharedEvidencePath(tenantId, crypto.randomUUID(), file.name);
      const { error } = await createClient()
        .storage.from(EVIDENCE_BUCKET)
        .upload(storagePath, file, { contentType: file.type || undefined });
      if (error) {
        setMessage({ kind: "error", text: t("detail.evidenceUploadFailed") });
        return;
      }
      const ids = selected;
      run(() => actions.attach(ids, { fileName: file.name, storagePath, sha256 }));
    } finally {
      setUploading(false);
    }
  }

  const busy = pending || uploading;
  const count = selected.length;
  const allChecked = total > 0 && count === total;

  return (
    <>
      <div className="bulk-top">
        <label className="bulk-all">
          <input
            type="checkbox"
            checked={allChecked}
            onChange={(e) => setAll(e.target.checked)}
            disabled={total === 0}
          />
          {t("bulk.selectAll")}
        </label>
        {message && (
          <p className={message.kind === "ok" ? "bulk-msg ok" : "bulk-msg err"} role="status">
            {message.text}
          </p>
        )}
      </div>

      {count > 0 && (
        <div className="bulk-tray" role="region" aria-label={t("bulk.label")}>
          <span className="bulk-count" aria-live="polite">
            {t("bulk.selected", { count })}
          </span>

          <button type="button" className="btn btn-sm" disabled={busy} onClick={() => run(() => actions.renew(selected))}>
            <RefreshCw size={15} strokeWidth={1.8} aria-hidden="true" />
            {t("detail.renew")}
          </button>

          <span className="bulk-assign">
            <select
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              aria-label={t("bulk.assignTo")}
              className="field-input"
              disabled={busy}
            >
              <option value="">{t("form.labelNoOwner")}</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              disabled={busy}
              onClick={() => run(() => actions.reassign(selected, owner || null))}
            >
              <UserCheck size={15} strokeWidth={1.8} aria-hidden="true" />
              {t("bulk.assign")}
            </button>
          </span>

          <label className={`btn btn-sm btn-ghost bulk-file${busy ? " off" : ""}`}>
            <Paperclip size={15} strokeWidth={1.8} aria-hidden="true" />
            {uploading ? t("bulk.working") : t("bulk.attach")}
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPTED_EXTENSIONS.join(",")}
              onChange={onFile}
              disabled={busy}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            className="btn-icon"
            onClick={() => setAll(false)}
            aria-label={t("bulk.clear")}
            title={t("bulk.clear")}
            disabled={busy}
          >
            <X size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
