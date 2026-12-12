"use client";

// Mirror of app/t/[token]: what a scanned tag shows, full screen over the
// sandbox chrome, from the visitor's in-browser register.

import { useSandbox } from "@/lib/sandbox/store";
import { TagNotFound, TagStatusCard } from "@/components/app/TagStatusCard";

export function TagPublicView({ id }: { id: string }) {
  const sb = useSandbox();
  const { locale, state, base } = sb;
  const o = state.obligations.find((x) => x.id === id && x.subjectType !== "PERSON");
  return (
    <div className="tagpub-overlay">
      {o ? (
        <TagStatusCard
          locale={locale}
          status={sb.statusOf(o)}
          title={o.title}
          subjectLabel={o.subjectLabel}
          place={sb.siteName(o.siteId) ?? o.area}
          validUntil={new Date(`${o.validUntil}T00:00:00Z`)}
          tenantName={state.tenant.name}
          now={new Date()}
          ctaHref={base}
        />
      ) : (
        <TagNotFound locale={locale} ctaHref={base} />
      )}
    </div>
  );
}
