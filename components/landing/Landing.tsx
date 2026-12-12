// The public landing page, one component for /, /ro and /de. A server
// component: the whole page arrives as HTML (what search engines index),
// motion is CSS only, and the only client code is the language switcher and
// the demo form. Text lives in lib/landing/copy.ts.

import Link from "next/link";
import { TagGlyph } from "@/components/TagGlyph";
import { LangSwitcher } from "@/components/LangSwitcher";
import { qrMatrix } from "@/lib/tags/qr";
import { LANDING_COPY, LAWS, SITE_URL, type LandingLocale } from "@/lib/landing/copy";
import { DemoForm } from "./DemoForm";
import { JsonLd } from "./JsonLd";
import "./landing.css";

function Check({ size = 16, stroke = "#2E9E5B", width = 2.2 }: { size?: number; stroke?: string; width?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function DownloadIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

function Qr({ size, label }: { size: number; label: string }) {
  const m = qrMatrix(SITE_URL);
  return (
    <svg viewBox={`0 0 ${m.viewBox} ${m.viewBox}`} width={size} height={size} shapeRendering="crispEdges" role="img" aria-label={label}>
      <rect width={m.viewBox} height={m.viewBox} fill="#fff" />
      <path d={m.path} fill="#16211C" />
    </svg>
  );
}

const DOT_COLORS = ["#2E9E5B", "#E3A017", "#2E9E5B", "#CE4331", "#2E9E5B", "#E3A017", "#2E9E5B", "#2E9E5B", "#E3A017", "#2E9E5B"];
const HERO_BARS = [58, 62, 60, 70, 74, 72, 81, 85, 88, 90, 93, 94];
const TODAY_BARS = [45, 52, 50, 61, 68, 72, 79, 84, 91];

export function Landing({ locale }: { locale: LandingLocale }) {
  const c = LANDING_COPY[locale];
  const laws = locale === "de" ? [...LAWS.slice(4), ...LAWS.slice(0, 4)] : LAWS;
  const nav = [
    { href: "#features", label: c.nav.features },
    { href: "#how", label: c.nav.how },
    { href: "#inspection", label: c.nav.inspection },
    { href: c.checkPath, label: c.nav.check },
    { href: "#faq", label: c.nav.faq },
  ];

  return (
    <div className="lp">
      <JsonLd copy={c} />

      {/* ============ NAV + HERO ============ */}
      <div className="lp-ink lp-dots lp-hero-wrap">
        <div className="lp-sweep lp-sweep-hero" aria-hidden="true" />
        <div className="lp-rings" aria-hidden="true" />

        <nav className="lp-nav" aria-label="Main">
          <Link href={c.path} className="lp-brand" aria-label={c.nav.home}>
            <TagGlyph color="#EAEDE7" statusColor="#2E9E5B" className="lp-brand-glyph" />
            <span>GED</span>
          </Link>
          <div className="lp-nav-links">
            {nav.map((n) => (
              <a key={n.href} href={n.href}>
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

        <header id="top" className="lp-hero">
          <div className="lp-hero-copy">
            <div className="lp-pill mono">
              <span className="lp-pulse" aria-hidden="true">
                <span />
                <span />
              </span>
              {c.hero.eyebrow}
            </div>
            <h1 className="lp-h1">
              {c.hero.h1a} <span className="lp-green">{c.hero.h1b}</span>
            </h1>
            <p className="lp-lede">{c.hero.lede}</p>
            <div className="lp-ctas">
              <a href="#cta" className="lp-btn lp-btn-lg">
                {c.hero.ctaDemo}
              </a>
              <Link href={c.checkPath} className="lp-btn-ghost">
                {c.hero.ctaCheck}
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <ul className="lp-proof">
              {c.hero.proof.map((p) => (
                <li key={p}>
                  <Check />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <div className="lp-hero-visual" aria-hidden="true">
            <div className="lp-board">
              <div className="lp-board-head">
                <span className="lp-board-title">{c.board.title}</span>
                <span className="mono">{c.board.green}</span>
              </div>
              <div className="lp-row">
                <span className="lp-dot lp-dot-valid" />
                <span className="lp-row-text">
                  <span className="lp-row-name">{c.board.rows[0].name}</span>
                  <span className="lp-row-sub">{c.board.rows[0].sub}</span>
                </span>
                <span className="lp-row-date mono">
                  {c.board.rows[0].date}
                  <small>{c.board.rows[0].note}</small>
                </span>
              </div>
              <div className="lp-row">
                <span className="lp-dot lp-dot-soon" />
                <span className="lp-row-text">
                  <span className="lp-row-name">{c.board.rows[1].name}</span>
                  <span className="lp-row-sub">{c.board.rows[1].sub}</span>
                </span>
                <span className="lp-row-date mono">
                  {c.board.rows[1].date}
                  <small className="lp-soon-ink">{c.board.rows[1].note}</small>
                </span>
              </div>
              <div className="lp-row lp-row-flip">
                <span className="lp-dot lp-flip-dot" />
                <span className="lp-row-text">
                  <span className="lp-row-name">{c.board.flip.name}</span>
                  <span className="lp-row-sub">{c.board.flip.sub}</span>
                </span>
                <span className="lp-row-date mono lp-flip">
                  <span className="lp-flip-a">
                    {c.board.flip.before}
                    <small className="lp-over-ink">{c.board.flip.beforeNote}</small>
                  </span>
                  <span className="lp-flip-b">
                    {c.board.flip.after}
                    <small className="lp-valid-ink">{c.board.flip.afterNote}</small>
                  </span>
                </span>
              </div>
              <div className="lp-bars">
                <span className="mono">{c.board.weeks}</span>
                {HERO_BARS.map((h, i) => (
                  <span
                    key={i}
                    className="lp-bar"
                    style={{ height: `${h}%`, animationDelay: `${i * 0.05}s`, background: i === 11 ? "#1E7A49" : i === 10 ? "#2E9E5B" : "#CBD0C7" }}
                  />
                ))}
              </div>
            </div>

            <div className="lp-float lp-teams lp-bob1">
              <span className="lp-teams-avatar">
                <TagGlyph color="#fff" statusColor="#2E9E5B" className="lp-teams-glyph" />
              </span>
              <span className="lp-teams-text">
                <span className="lp-teams-from">{c.board.teams.from}</span>
                <strong>{c.board.teams.title}</strong>
                <span className="lp-over-ink">{c.board.teams.line}</span>
              </span>
            </div>

            <div className="lp-float lp-tag lp-bob2">
              <span className="lp-tag-text">
                <span className="lp-tag-brand">
                  <TagGlyph className="lp-tag-glyph" />
                  GED
                </span>
                <span className="lp-tag-name">{c.board.tag.name}</span>
                <span className="lp-tag-place">{c.board.tag.place}</span>
                <span className="lp-tag-scan mono">{c.board.tag.scan}</span>
              </span>
              <Qr size={84} label="QR" />
            </div>

            <div className="lp-float lp-packpill lp-bob3">
              <span className="lp-packpill-icon">
                <DownloadIcon />
              </span>
              {c.board.pack}
            </div>
          </div>
        </header>
      </div>

      {/* ============ LAWS ============ */}
      <section className="lp-laws" aria-label={c.laws}>
        <div className="lp-wrap lp-laws-in">
          <span className="mono lp-laws-label">{c.laws}</span>
          <ul className="mono lp-chips">
            {laws.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* ============ MARQUEE ============ */}
      <section className="lp-marquee-wrap" aria-label={c.features.h2}>
        <ul className="lp-marquee-list lp-sr">
          {c.marquee.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        <div className="lp-marquee" aria-hidden="true">
          {[0, 1].map((copy) =>
            c.marquee.map((m, i) => (
              <span key={`${copy}-${m}`} className="lp-marquee-item">
                <span>{m}</span>
                <span className="lp-marquee-dot" style={{ background: DOT_COLORS[i % DOT_COLORS.length] }} />
              </span>
            ))
          )}
        </div>
      </section>

      {/* ============ HOW ============ */}
      <section id="how" className="lp-wrap lp-section">
        <div className="lp-head">
          <span className="lp-eyebrow mono">{c.how.eyebrow}</span>
          <h2 className="lp-h2">{c.how.h2}</h2>
        </div>
        <ol className="lp-steps">
          {c.how.steps.map((s, i) => (
            <li key={s.t} className={i === 3 ? "lp-step lp-step-ink" : "lp-step"}>
              <span className="lp-step-n mono">{String(i + 1).padStart(2, "0")}</span>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ============ FEATURES ============ */}
      <section id="features" className="lp-band">
        <div className="lp-wrap lp-section">
          <div className="lp-head lp-head-split">
            <div className="lp-head">
              <span className="lp-eyebrow mono">{c.features.eyebrow}</span>
              <h2 className="lp-h2">{c.features.h2}</h2>
            </div>
            <p className="lp-head-sub">{c.features.sub}</p>
          </div>

          <div className="lp-bento">
            <article className="lp-card lp-card-ink lp-card-wide">
              <div className="lp-card-copy">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2E9E5B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 3v2M21 12h-2" />
                </svg>
                <h3>{c.features.today.t}</h3>
                <p>{c.features.today.d}</p>
              </div>
              <div className="lp-today" aria-hidden="true">
                <div className="lp-kpi"><span>{c.features.today.valid}</span><strong className="mono lp-k-valid">41</strong></div>
                <div className="lp-kpi"><span>{c.features.today.expiring}</span><strong className="mono lp-k-soon">6</strong></div>
                <div className="lp-kpi"><span>{c.features.today.overdue}</span><strong className="mono lp-k-over">2</strong></div>
                <div className="lp-trend">
                  {TODAY_BARS.map((h, i) => (
                    <span key={i} className="lp-bar" style={{ height: `${h}%`, animationDelay: `${i * 0.05}s`, background: i === 8 ? "#2E9E5B" : i === 7 ? "#1E7A49" : "#31413A" }} />
                  ))}
                </div>
              </div>
            </article>

            <article className="lp-card">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1E7A49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              <h3>{c.features.alerts.t}</h3>
              <p>{c.features.alerts.d}</p>
              <ul className="lp-mini-chips mono">
                {c.features.alerts.chips.map((ch) => (
                  <li key={ch}>{ch}</li>
                ))}
              </ul>
            </article>

            <article className="lp-card">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1E7A49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                <path d="M7 12h10" />
              </svg>
              <h3>{c.features.scan.t}</h3>
              <p>{c.features.scan.d}</p>
              <div className="lp-scan" aria-hidden="true">
                <span>{c.features.scan.file}</span>
                <span className="mono lp-scan-date">{c.features.scan.date}</span>
              </div>
            </article>

            <article className="lp-card">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1E7A49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
              </svg>
              <h3>{c.features.qr.t}</h3>
              <p>{c.features.qr.d}</p>
            </article>

            <article className="lp-card">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1E7A49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                <path d="M14 3v5h5M9 13h6M9 17h4" />
              </svg>
              <h3>{c.features.docs.t}</h3>
              <p>{c.features.docs.d}</p>
            </article>

            <article className="lp-card lp-card-full">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1E7A49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
                <path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6" />
              </svg>
              <h3>{c.features.team.t}</h3>
              <p>{c.features.team.d}</p>
            </article>
          </div>
        </div>
      </section>

      {/* ============ INSPECTION PACK ============ */}
      <section id="inspection" className="lp-ink lp-dots">
        <div className="lp-wrap lp-section lp-split">
          <div className="lp-split-copy">
            <span className="lp-eyebrow mono lp-eyebrow-ink">{c.inspection.eyebrow}</span>
            <h2 className="lp-h2 lp-h2-xl">{c.inspection.h2}</h2>
            <p className="lp-body-ink">{c.inspection.lede}</p>
            <ul className="lp-ticks">
              {c.inspection.points.map((p) => (
                <li key={p}>
                  <span className="lp-tick">
                    <Check size={13} width={3} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="lp-split-visual" aria-hidden="true">
            <div className="lp-ready">
              <span className="lp-ready-title">{c.inspection.ready}</span>
              <div className="lp-ready-grid">
                <div className="lp-ready-k lp-rk-valid"><span>{c.inspection.valid}</span><strong className="mono">41</strong></div>
                <div className="lp-ready-k lp-rk-soon"><span>{c.inspection.expiring}</span><strong className="mono">6</strong></div>
                <div className="lp-ready-k lp-rk-over"><span>{c.inspection.overdue}</span><strong className="mono">2</strong></div>
                <div className="lp-ready-k lp-rk-none"><span>{c.inspection.noProof}</span><strong className="mono">3</strong></div>
              </div>
              <div className="lp-ready-btn">
                <DownloadIcon size={18} />
                {c.inspection.download}
              </div>
            </div>
            <div className="lp-tree mono">
              {c.inspection.tree.map((line, i) => (
                <div key={line} className={i === 0 ? "lp-tree-root" : undefined}>
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ QR TAGS ============ */}
      <section className="lp-wrap lp-section lp-split lp-split-reverse">
        <div className="lp-qr-visual" aria-hidden="true">
          <div className="lp-extinguisher">
            <div className="lp-extinguisher-head" />
            <div className="lp-tag lp-tag-big">
              <span className="lp-tag-text">
                <span className="lp-tag-brand">
                  <TagGlyph className="lp-tag-glyph" />
                  GED
                </span>
                <span className="lp-tag-name">{c.qr.tagName}</span>
                <span className="lp-tag-place">{c.qr.tagPlace}</span>
                <span className="lp-tag-scan mono">{c.qr.scan}</span>
              </span>
              <Qr size={104} label="QR" />
            </div>
          </div>
          <div className="lp-phone">
            <div className="lp-phone-screen">
              <div className="lp-phone-band">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="m8 12 3 3 5-6" />
                </svg>
                <span className="lp-phone-status">{c.qr.status}</span>
                <span className="mono lp-phone-date">{c.qr.validUntil}</span>
                <span className="lp-phone-days">{c.qr.daysLeft}</span>
              </div>
              <div className="lp-phone-body">
                <span className="lp-phone-name">{c.qr.tagName}</span>
                <span className="lp-phone-sub">{c.qr.company}</span>
                <span className="mono lp-phone-live">{c.qr.live}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="lp-split-copy">
          <span className="lp-eyebrow mono">{c.qr.eyebrow}</span>
          <h2 className="lp-h2 lp-h2-xl">{c.qr.h2}</h2>
          <p className="lp-body">{c.qr.lede}</p>
          <ul className="lp-facts mono">
            {c.qr.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* ============ FREE CHECK ============ */}
      <section id="check" className="lp-check-wrap">
        <div className="lp-check">
          <div className="lp-check-ring" aria-hidden="true" />
          <div className="lp-check-copy">
            <span className="lp-eyebrow mono lp-eyebrow-green">{c.check.eyebrow}</span>
            <h2 className="lp-h2">{c.check.h2}</h2>
            <p>{c.check.lede}</p>
            <Link href={c.checkPath} className="lp-btn-white">
              {c.check.cta}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="lp-quiz" aria-hidden="true">
            <div className="lp-quiz-top mono">
              <span>{c.check.progress}</span>
              <span>37%</span>
            </div>
            <div className="lp-quiz-bar">
              <span />
            </div>
            <span className="lp-quiz-q">{c.check.question}</span>
            <div className="lp-quiz-opts">
              {c.check.options.map((o, i) => (
                <span key={o} className={i === 0 || i === 1 || i === 3 ? "on" : undefined}>
                  {o}
                </span>
              ))}
            </div>
            <div className="lp-quiz-foot">
              <span>
                {c.check.soFar} <strong className="mono">{c.check.count}</strong>
              </span>
              <span className="lp-quiz-next">{c.check.next}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ============ SECURITY ============ */}
      <section className="lp-band">
        <div className="lp-wrap lp-section lp-sec">
          <div className="lp-head">
            <span className="lp-eyebrow mono">{c.security.eyebrow}</span>
            <h2 className="lp-h2">{c.security.h2}</h2>
            <p className="lp-body">{c.security.lede}</p>
          </div>
          <div className="lp-sec-grid">
            {c.security.items.map((it) => (
              <div key={it.t} className="lp-sec-item">
                <h3>{it.t}</h3>
                <p>{it.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section id="faq" className="lp-faq lp-section">
        <div className="lp-head lp-head-center">
          <span className="lp-eyebrow mono">{c.faq.eyebrow}</span>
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

      {/* ============ FINAL CTA ============ */}
      <section id="cta" className="lp-ink lp-dots lp-cta">
        <div className="lp-sweep lp-sweep-cta" aria-hidden="true" />
        <div className="lp-cta-in">
          <h2 className="lp-h2 lp-h2-cta">{c.cta.h2}</h2>
          <p className="lp-body-ink">{c.cta.lede}</p>
          <DemoForm
            label={c.cta.emailLabel}
            placeholder={c.cta.placeholder}
            button={c.cta.button}
            subject={c.cta.mailSubject}
            body={c.cta.mailBody}
          />
          <Link href={c.checkPath} className="lp-cta-alt">
            {c.cta.alt}
          </Link>
        </div>
      </section>

      <LandingFooter locale={locale} />
    </div>
  );
}

export function LandingFooter({ locale }: { locale: LandingLocale }) {
  const c = LANDING_COPY[locale];
  return (
    <footer className="lp-foot">
      <div className="lp-wrap lp-foot-grid">
        <div className="lp-foot-brand">
          <span className="lp-foot-logo">
            <TagGlyph color="#EAEDE7" statusColor="#2E9E5B" className="lp-foot-glyph" />
            <span>GED — Get Expiration Date</span>
          </span>
          <p>{c.footer.tagline}</p>
        </div>
        <div className="lp-foot-col">
          <span className="mono">{c.footer.product}</span>
          <a href={`${c.path === "/" ? "" : c.path}/#features`}>{c.nav.features}</a>
          <a href={`${c.path === "/" ? "" : c.path}/#inspection`}>{c.nav.inspection}</a>
          <Link href={c.checkPath}>{c.nav.check}</Link>
          <Link href="/login">{c.nav.login}</Link>
        </div>
        <div className="lp-foot-col">
          <span className="mono">{c.footer.languages}</span>
          <a href="/" hrefLang="en">English</a>
          <a href="/ro" hrefLang="ro">Română</a>
          <a href="/de" hrefLang="de">Deutsch</a>
        </div>
        <div className="lp-foot-col">
          <span className="mono">{c.footer.company}</span>
          <span>{c.footer.address}</span>
          <a href="mailto:contact@verumsell.com">contact@verumsell.com</a>
        </div>
      </div>
      <div className="lp-wrap lp-foot-bottom">{c.footer.rights}</div>
    </footer>
  );
}
