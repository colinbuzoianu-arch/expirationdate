// The free obligations check page: hero, the quiz, and below it the content
// search engines read — the obligations every employer has (straight from
// the catalogue, server-rendered), how the check works, an FAQ — then the
// demo request. Text: lib/landing/check-copy.ts.

import { getCatalogue } from "@/lib/catalogue";
import type { CatalogueEntry } from "@/lib/catalogue/types";
import { createTranslator } from "@/lib/i18n";
import { recurrenceLabel } from "@/lib/domain/recurrence";
import { CHECK_COPY } from "@/lib/landing/check-copy";
import { LANDING_COPY, SITE_URL, type LandingLocale } from "@/lib/landing/copy";
import { SiteNav } from "../SiteNav";
import { LandingFooter } from "../Landing";
import { DemoForm } from "../DemoForm";
import { ObligationsCheck } from "./ObligationsCheck";
import "../landing.css";

function universal(country: "RO" | "DE"): CatalogueEntry[] {
  return getCatalogue(country).filter((e) => "always" in e.triggers && e.triggers.always === true);
}

export function CheckPage({ locale }: { locale: LandingLocale }) {
  const c = CHECK_COPY[locale];
  const l = LANDING_COPY[locale];
  const t = createTranslator(locale);
  const countries: ("RO" | "DE")[] = locale === "ro" ? ["RO"] : locale === "de" ? ["DE"] : ["RO", "DE"];

  return (
    <div className="lp">
      <CheckJsonLd locale={locale} />
      <div className="lp-ink lp-dots ck-hero-wrap">
        <div className="lp-sweep lp-sweep-hero" aria-hidden="true" />
        <SiteNav locale={locale} onLanding={false} />
        <header className="ck-hero">
          <nav aria-label="Breadcrumb" className="ck-crumbs mono">
            <a href={l.path}>GED</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{c.breadcrumb}</span>
          </nav>
          <div className="lp-pill mono">
            <span className="lp-pulse" aria-hidden="true">
              <span />
              <span />
            </span>
            {c.hero.eyebrow}
          </div>
          <h1 className="lp-h1 ck-h1">{c.hero.h1}</h1>
          <p className="lp-lede ck-lede">{c.hero.lede}</p>
          <ul className="lp-proof ck-facts">
            {c.hero.facts.map((f) => (
              <li key={f}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2E9E5B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                {f}
              </li>
            ))}
          </ul>
        </header>
      </div>

      <section className="ck-tool-wrap" aria-label={c.hero.h1}>
        <ObligationsCheck locale={locale} defaultCountry={locale === "de" ? "DE" : locale === "ro" ? "RO" : null} />
      </section>

      <section className="lp-wrap lp-section ck-universal">
        <div className="lp-head">
          <h2 className="lp-h2">{c.universal.h2}</h2>
          <p className="lp-body">{c.universal.sub}</p>
        </div>
        <div className={countries.length > 1 ? "ck-uni-grid ck-uni-2" : "ck-uni-grid"}>
          {countries.map((country) => (
            <div key={country} className="ck-uni-col">
              {countries.length > 1 && <h3 className="ck-uni-country">{t(`intake.country.${country}`)}</h3>}
              <ul className="ck-uni-list">
                {universal(country).map((e) => (
                  <li key={e.id}>
                    <span className="ck-item-title">{e.title}</span>
                    <span className="ck-uni-meta">
                      <span className="mono">{e.legalBasis}</span>
                      <span>{recurrenceLabel(e.recurrence, t)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-band">
        <div className="lp-wrap lp-section">
          <div className="lp-head">
            <h2 className="lp-h2">{c.how.h2}</h2>
          </div>
          <ol className="lp-steps ck-how">
            {c.how.points.map((p, i) => (
              <li key={p.t} className="lp-step">
                <span className="lp-step-n mono">{String(i + 1).padStart(2, "0")}</span>
                <h3>{p.t}</h3>
                <p>{p.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-faq lp-section">
        <div className="lp-head lp-head-center">
          <h2 className="lp-h2">{c.faq.h2}</h2>
        </div>
        <div className="lp-faq-list">
          {c.faq.items.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>
                <h3>{f.q}</h3>
                <span className="lp-plus" aria-hidden="true">
                  +
                </span>
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="cta" className="lp-ink lp-dots lp-cta">
        <div className="lp-sweep lp-sweep-cta" aria-hidden="true" />
        <div className="lp-cta-in">
          <h2 className="lp-h2 lp-h2-cta">{c.cta.h2}</h2>
          <p className="lp-body-ink">{c.cta.lede}</p>
          <DemoForm label={l.cta.emailLabel} placeholder={l.cta.placeholder} button={l.cta.button} subject={l.cta.mailSubject} body={l.cta.mailBody} />
        </div>
      </section>

      <LandingFooter locale={locale} />
    </div>
  );
}

function CheckJsonLd({ locale }: { locale: LandingLocale }) {
  const c = CHECK_COPY[locale];
  const l = LANDING_COPY[locale];
  const url = `${SITE_URL}${l.checkPath}`;
  const home = `${SITE_URL}${l.path === "/" ? "/" : l.path}`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        name: c.hero.h1,
        url,
        description: c.meta.description,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: locale,
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        publisher: { "@id": `${SITE_URL}/#org` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "GED", item: home },
          { "@type": "ListItem", position: 2, name: c.breadcrumb, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage: locale,
        mainEntity: c.faq.items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />;
}
