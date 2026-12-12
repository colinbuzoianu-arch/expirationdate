// What a scanned QR tag shows: one glance, green / amber / red, readable on a
// phone in a noisy hall. Shared by the public page (app/t/[token]) and the
// sandbox. Only status, dates and the thing's name — never owners, people,
// evidence or anything else from the register.

import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import { TagGlyph } from "@/components/TagGlyph";
import { createTranslator, type Locale } from "@/lib/i18n";
import { plural } from "@/lib/i18n/plural";
import { formatDataDate } from "@/lib/i18n/dates";
import { daysUntil, type Status } from "@/lib/domain/status";

const ICON = { valid: CircleCheck, soon: CircleAlert, overdue: CircleX } as const;

export function TagStatusCard({
  locale,
  status,
  title,
  subjectLabel,
  place,
  validUntil,
  tenantName,
  now,
  ctaHref,
}: {
  locale: Locale;
  status: Status;
  title: string;
  subjectLabel: string;
  place: string | null;
  validUntil: Date;
  tenantName: string;
  now: Date;
  ctaHref: string;
}) {
  const t = createTranslator(locale);
  const Icon = ICON[status];
  const days = daysUntil(validUntil, now);
  const date = formatDataDate(validUntil, locale);
  return (
    <main className={`tagpub tagpub-${status}`}>
      <section className="tagpub-band">
        <Icon size={56} strokeWidth={1.8} aria-hidden="true" />
        <h1>{t(`tag.public.headline.${status}`)}</h1>
        <p className="tagpub-date">
          {status === "overdue" ? t("tag.public.expiredOn", { date }) : t("tag.public.validUntil", { date })}
        </p>
        {status !== "overdue" && <p className="tagpub-days">{plural(t, locale, "tag.public.days", days)}</p>}
        {status === "overdue" && <p className="tagpub-days">{t("tag.public.overdueAdvice")}</p>}
      </section>
      <section className="tagpub-what">
        <h2>{title}</h2>
        <p>{[subjectLabel, place].filter(Boolean).join(" · ")}</p>
        <p className="tagpub-live">{t("tag.public.live", { tenant: tenantName })}</p>
      </section>
      <TagPublicFooter locale={locale} ctaHref={ctaHref} />
    </main>
  );
}

export function TagNotFound({ locale, ctaHref }: { locale: Locale; ctaHref: string }) {
  const t = createTranslator(locale);
  return (
    <main className="tagpub tagpub-gone">
      <section className="tagpub-band">
        <CircleX size={56} strokeWidth={1.8} aria-hidden="true" />
        <h1>{t("tag.public.notFound")}</h1>
        <p className="tagpub-days">{t("tag.public.notFoundBody")}</p>
      </section>
      <TagPublicFooter locale={locale} ctaHref={ctaHref} />
    </main>
  );
}

function TagPublicFooter({ locale, ctaHref }: { locale: Locale; ctaHref: string }) {
  const t = createTranslator(locale);
  return (
    <div className="tagpub-foot">
      <a href={ctaHref}>
        <TagGlyph className="tagpub-glyph" />
        <span>{t("tag.public.cta")}</span>
      </a>
    </div>
  );
}
