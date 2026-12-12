// The public site's top bar (landing page, free check): brand, section links,
// language switcher, log in, book a demo; a menu button below 1100 px.
// Section links point at the landing page's anchors from any page.

import Link from "next/link";
import { TagGlyph } from "@/components/TagGlyph";
import { LangSwitcher } from "@/components/LangSwitcher";
import { LANDING_COPY, type LandingLocale } from "@/lib/landing/copy";

export function SiteNav({ locale, onLanding = true }: { locale: LandingLocale; onLanding?: boolean }) {
  const c = LANDING_COPY[locale];
  const base = onLanding ? "" : c.path === "/" ? "/" : c.path;
  const nav = [
    { href: `${base}#features`, label: c.nav.features },
    { href: `${base}#inspection`, label: c.nav.inspection },
    { href: c.checkPath, label: c.nav.check },
    { href: `${base}#faq`, label: c.nav.faq },
  ];
  return (
    <nav className="lp-nav" aria-label="Main">
      <Link href={c.path} className="lp-brand" aria-label={c.nav.home}>
        <TagGlyph color="#EAEDE7" statusColor="#2E9E5B" className="lp-brand-glyph" />
        <span>GED</span>
      </Link>
      <div className="lp-nav-links">
        {nav.map((n) => (
          <a key={n.href} href={n.href} aria-current={n.href === c.checkPath && !onLanding ? "page" : undefined}>
            {n.label}
          </a>
        ))}
      </div>
      <div className="lp-nav-right">
        <LangSwitcher current={locale} variant="dark" />
        <Link href="/login" className="lp-login">
          {c.nav.login}
        </Link>
        <a href="#cta" className="lp-btn lp-btn-sm">
          {c.nav.demo}
        </a>
        <details className="lp-menu">
          <summary aria-label={c.nav.menu}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EAEDE7" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </summary>
          <div className="lp-menu-panel">
            {nav.map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
            ))}
            <Link href="/login">{c.nav.login}</Link>
            <LangSwitcher current={locale} variant="dark" />
          </div>
        </details>
      </div>
    </nav>
  );
}
