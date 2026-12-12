"use client";

// Mirror of app/dashboard/tags: the same picker and the same printable
// sheet. The QR opens this sandbox's own tag page (…/sandbox/t/<id>), which
// reads the visitor's in-browser register — the page says so.

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSandbox } from "@/lib/sandbox/store";
import { plural } from "@/lib/i18n/plural";
import { PageHeader } from "@/components/app/PageHeader";
import { TagSheet } from "@/components/app/TagSheet";
import { TagPicker } from "@/components/app/TagPicker";
import { PrintButton } from "@/components/app/PrintButton";

export function TagsView() {
  const sb = useSandbox();
  const { t, s, locale, state, base } = sb;
  const sp = useSearchParams();
  const [origin, setOrigin] = useState("https://getexpirationdate.com");
  useEffect(() => setOrigin(window.location.origin), []);

  const options = state.obligations
    .filter((o) => o.subjectType !== "PERSON")
    .sort((a, b) => a.subjectLabel.localeCompare(b.subjectLabel) || a.title.localeCompare(b.title))
    .map((o) => ({ id: o.id, title: o.title, subjectLabel: o.subjectLabel }));
  const asked = sp.getAll("id");
  const selected = new Set(asked.length ? asked.filter((id) => options.some((o) => o.id === id)) : options.map((o) => o.id));
  const tags = options
    .filter((o) => selected.has(o.id))
    .map((o) => ({ ...o, url: `${origin}${base}/t/${o.id}` }));

  return (
    <>
      <div className="no-print tags-head">
        <PageHeader
          title={t("tags.title")}
          searchPlaceholder=""
          actions={tags.length > 0 ? <PrintButton label={`${t("tags.print")} (${plural(t, locale, "tags.count", tags.length)})`} /> : undefined}
        />
        <p className="pg-intro">{t("tags.intro")}</p>
        <p className="no-health">
          {t("tags.personNote")} {t("tags.paper")}
        </p>
        <p className="renew-hint">{s.tagsSandboxNote}</p>
        {options.length === 0 ? (
          <p className="empty-filter">{t("tags.none")}</p>
        ) : (
          <TagPicker locale={locale} options={options} selected={selected} action={`${base}/tags`} />
        )}
      </div>
      {tags.length > 0 && <TagSheet tags={tags} scanLabel={t("tags.label.scan")} tenantName={state.tenant.name} />}
    </>
  );
}
