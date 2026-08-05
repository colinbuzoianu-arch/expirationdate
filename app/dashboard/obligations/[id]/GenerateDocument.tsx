"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { generateDocumentAction, saveGeneratedDocumentAction } from "./actions";
import type { DocumentTemplate } from "@/lib/documents/types";
import type { GeneratedDocument } from "@/lib/documents/generate";
import { t } from "@/lib/i18n/app.en";

export function GenerateDocument({
  obligationId,
  templates,
  isDemo,
}: {
  obligationId: string;
  templates: DocumentTemplate[];
  isDemo: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string>(templates[0]?.type ?? "");
  const [pending, setPending] = useState(false);
  const [generated, setGenerated] = useState<GeneratedDocument | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (templates.length === 0) return null;

  async function handleGenerate() {
    setPending(true);
    setError(null);
    const result = await generateDocumentAction(obligationId, selectedType);
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    setGenerated(result.data);
  }

  async function handleSave() {
    if (!generated) return;
    setSaving(true);
    setError(null);
    const result = await saveGeneratedDocumentAction(obligationId, selectedType, generated);
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSaved(true);
    router.refresh();
  }

  function handleDiscard() {
    setGenerated(null);
  }

  if (saved) {
    return <p className="alert-info">{t("documents.saveSuccess")}</p>;
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => setOpen(true)}
        disabled={isDemo}
        title={isDemo ? t("documents.demoTooltip") : undefined}
      >
        {t("documents.generateButton")}
      </button>
    );
  }

  if (!generated) {
    const selectedTemplate = templates.find((tpl) => tpl.type === selectedType);
    return (
      <div className="detail-card" style={{ marginTop: 12 }}>
        <div className="section-h">{t("documents.selectTitle")}</div>
        <select
          className="field-input"
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          style={{ maxWidth: 400 }}
        >
          {templates.map((tpl) => (
            <option key={tpl.type} value={tpl.type}>
              {tpl.label}
            </option>
          ))}
        </select>
        {selectedTemplate && <p className="renew-hint">{selectedTemplate.description}</p>}
        {error && <p className="alert-error">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={handleGenerate} disabled={pending}>
            {pending ? t("documents.generating") : t("documents.generate")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)} disabled={pending}>
            {t("form.cancel")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="detail-card" style={{ marginTop: 12 }}>
      <p className="draftbar">{generated.disclaimer}</p>
      <div className="section-h">{generated.title}</div>
      <pre
        className="mono"
        style={{ whiteSpace: "pre-wrap", fontSize: 12.5, maxHeight: 480, overflowY: "auto" }}
      >
        {generated.content}
      </pre>
      {error && <p className="alert-error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn" onClick={handleSave} disabled={saving}>
          {saving ? t("documents.saving") : t("documents.saveTracking")}
        </button>
        <button type="button" className="btn btn-ghost" onClick={handleDiscard} disabled={saving}>
          {t("documents.discard")}
        </button>
      </div>
    </div>
  );
}
