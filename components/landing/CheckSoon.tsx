// The free obligations check's address, live before the tool is: every
// "Which obligations apply to me?" link already points here, so nothing 404s
// and the URL is final. Not indexed until the real page replaces this.

import Link from "next/link";
import { TagGlyph } from "@/components/TagGlyph";
import { LangSwitcher } from "@/components/LangSwitcher";
import { LANDING_COPY, type LandingLocale } from "@/lib/landing/copy";
import { DemoForm } from "./DemoForm";
import { LandingFooter } from "./Landing";
import "./landing.css";

export function CheckSoon({ locale }: { locale: LandingLocale }) {
  const c = LANDING_COPY[locale];
  return (
    <div className="lp">
      <div className="lp-ink lp-dots">
        <div className="lp-sweep lp-sweep-hero" aria-hidden="true" />
        <nav className="lp-nav" aria-label="Main">
          <Link href={c.path} className="lp-brand" aria-label={c.nav.home}>
            <TagGlyph color="#EAEDE7" statusColor="#2E9E5B" className="lp-brand-glyph" />
            <span>GED</span>
          </Link>
          <div className="lp-nav-right">
            <LangSwitcher current={locale} variant="dark" />
            <Link href="/login" className="lp-login">
              {c.nav.login}
            </Link>
          </div>
        </nav>
        <main className="lp-soon">
          <div className="lp-soon-in">
            <span className="lp-eyebrow mono lp-eyebrow-ink">{c.check.eyebrow}</span>
            <h1 className="lp-h1">{c.soon.h1}</h1>
            <p className="lp-lede">{c.soon.lede}</p>
            <DemoForm
              label={c.cta.emailLabel}
              placeholder={c.cta.placeholder}
              button={c.cta.button}
              subject={c.soon.title}
              body={c.cta.mailBody}
            />
            <Link href={c.path} className="lp-soon-back">
              {c.soon.back}
            </Link>
          </div>
        </main>
      </div>
      <LandingFooter locale={locale} />
    </div>
  );
}
