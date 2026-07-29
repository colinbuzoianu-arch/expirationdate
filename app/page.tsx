"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TagGlyph } from "@/components/TagGlyph";
import { LangSwitcher } from "@/components/LangSwitcher";

export default function LandingPage() {
  useEffect(() => {
    document.documentElement.lang = "en";
  }, []);

  useEffect(() => {
    // scroll reveals
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

    // one orchestrated moment: overdue -> valid, GED's job in a gesture
    const reduce = window.matchMedia(
      "(prefers-reduced-motion:reduce)"
    ).matches;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!reduce) {
      timer = setTimeout(() => {
        const dot = document.getElementById("flipDot");
        const date = document.getElementById("flipDate");
        const label = document.getElementById("flipLabel");
        if (dot && date && label) {
          dot.classList.remove("s-over");
          dot.classList.add("s-valid");
          if (date.firstChild) date.firstChild.nodeValue = "2027-07-10";
          label.textContent = "renewed · valid until";
        }
      }, 1400);
    }

    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, []);

  const focusEmail = () =>
    (document.getElementById("email-top") as HTMLInputElement | null)?.focus();

  return (
    <>
      <nav>
        <div className="wrap nav-in">
          <Link href="/" className="brand" aria-label="GED — Get Expiration Date home">
            <TagGlyph />
            GED
          </Link>
          <div className="nav-links">
            <a href="#platform">Platform</a>
            <a href="#expires">What expires</a>
            <a href="#how">How it works</a>
            <a href="#security">Security</a>
          </div>
          <div className="nav-right">
            <LangSwitcher current="en" />
            <button className="btn" onClick={focusEmail}>
              Get early access
            </button>
          </div>
        </div>
      </nav>

      <header className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Safety &amp; health compliance, on time</div>
            <h1>
              Keep every obligation <span className="g">in the green.</span>
            </h1>
            <p className="lede">
              GED is the live expiry radar for your site&apos;s safety &amp; health
              obligations — training, PPE, equipment, chemicals, permits. It watches
              every date, alerts you before anything lapses, and produces an
              audit-ready record in one click.
            </p>
            <div className="cta">
              <input
                id="email-top"
                type="email"
                placeholder="you@company.com"
                aria-label="Work email"
              />
              <button className="btn">Get early access</button>
            </div>
            <div className="reassure">
              <span>
                <i className="dot"></i>No credit card
              </span>
              <span>
                <i className="dot"></i>Import your list in minutes
              </span>
              <span>
                <i className="dot"></i>GDPR by design · EU-hosted
              </span>
            </div>
          </div>

          <div className="board reveal" aria-hidden="true">
            <div className="board-head">
              <span className="t">Compliance radar — Site A</span>
              <span className="c">42 items</span>
            </div>
            <div className="chip">
              <span className="sdot s-valid"></span>
              <span>
                <span className="name">Forklift operator — re-evaluation</span>
                <br />
                <span className="sub">V. Pop · training</span>
              </span>
              <span className="date">
                2027-04-18<small>valid until</small>
              </span>
            </div>
            <div className="chip">
              <span className="sdot s-soon"></span>
              <span>
                <span className="name">Fire extinguishers — inspection</span>
                <br />
                <span className="sub">Hall 2 · PSI</span>
              </span>
              <span className="date">
                2026-08-30<small>in 33 days</small>
              </span>
            </div>
            <div className="chip">
              <span className="sdot s-over" id="flipDot"></span>
              <span>
                <span className="name">Work-at-height authorization</span>
                <br />
                <span className="sub">Crew B · permit</span>
              </span>
              <span className="date" id="flipDate">
                2026-07-10<small id="flipLabel">overdue</small>
              </span>
            </div>
            <div className="chip">
              <span className="sdot s-valid"></span>
              <span>
                <span className="name">Overhead crane — ISCIR revision</span>
                <br />
                <span className="sub">Bay 4 · equipment</span>
              </span>
              <span className="date">
                2026-11-02<small>valid until</small>
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="legend">
        <div className="wrap legend-in">
          <span>
            <i className="sdot s-valid"></i> Valid — comfortably ahead
          </span>
          <span>
            <i className="sdot s-soon"></i> Expiring soon — renew now
          </span>
          <span>
            <i className="sdot s-over"></i> Overdue — a finding waiting to happen
          </span>
        </div>
      </div>

      <section className="pad platform" id="platform">
        <div className="wrap">
          <div className="sec-eyebrow reveal">The platform</div>
          <h2 className="reveal">Your whole site on one board.</h2>
          <p className="sec-sub reveal">
            Every obligation, colour-coded by status, filtered by area, owner or
            type. This is what an EHS manager opens on Monday morning instead of a
            spreadsheet nobody trusts.
          </p>

          <div className="appwin reveal">
            <div className="appbar">
              <span className="dots">
                <i></i>
                <i></i>
                <i></i>
              </span>
              <span className="url">app.getexpirationdate.com/site-a</span>
              <span className="who">EHS Manager · Site A</span>
            </div>
            <div className="appbody">
              <div className="stats">
                <div className="stat v">
                  <div className="num">38</div>
                  <div className="lab">Valid — comfortably ahead</div>
                </div>
                <div className="stat s">
                  <div className="num">6</div>
                  <div className="lab">Expiring in the next 60 days</div>
                </div>
                <div className="stat o">
                  <div className="num">2</div>
                  <div className="lab">Overdue — act now</div>
                </div>
              </div>
              <div className="tabrow">
                <span className="tab on">All</span>
                <span className="tab">Training</span>
                <span className="tab">Equipment</span>
                <span className="tab">PPE</span>
                <span className="tab">Chemicals</span>
                <span className="tab">Permits</span>
              </div>
              <div className="trow head">
                <span>Obligation</span>
                <span className="cell">Area</span>
                <span className="cell">Valid until</span>
                <span>Status</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Work-at-height authorization</span>
                  <br />
                  <span className="on-sub">Crew B · permit</span>
                </span>
                <span className="cell">Maintenance</span>
                <span className="cell dt">2026-07-10</span>
                <span className="pill p-over">OVERDUE</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Fire extinguishers — inspection</span>
                  <br />
                  <span className="on-sub">Hall 2 · PSI</span>
                </span>
                <span className="cell">Facilities</span>
                <span className="cell dt">2026-08-30</span>
                <span className="pill p-soon">33 DAYS</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Fall-arrest harnesses ×12</span>
                  <br />
                  <span className="on-sub">PPE service life</span>
                </span>
                <span className="cell">Maintenance</span>
                <span className="cell dt">2026-09-15</span>
                <span className="pill p-soon">49 DAYS</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Forklift operator — re-evaluation</span>
                  <br />
                  <span className="on-sub">V. Pop · training</span>
                </span>
                <span className="cell">Logistics</span>
                <span className="cell dt">2027-04-18</span>
                <span className="pill p-ok">VALID</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">SDS review — solvents store</span>
                  <br />
                  <span className="on-sub">chemical safety</span>
                </span>
                <span className="cell">EHS</span>
                <span className="cell dt">2027-01-15</span>
                <span className="pill p-ok">VALID</span>
              </div>
            </div>
          </div>

          <div className="caps">
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Live radar dashboard
              </div>
              <p>
                Every obligation on one board, colour-coded valid, expiring or
                overdue. Filter by area, owner or type.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Escalating reminders
              </div>
              <p>
                Alerts at 60, 30 and 7 days that go to the responsible owner — and
                escalate if a renewal slips past its date.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>One-click audit export
              </div>
              <p>
                A timestamped PDF register, with the certificate behind each item,
                ready for any inspection.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Spreadsheet import
              </div>
              <p>
                Upload the list you already keep. GED reads it and builds your live
                register in minutes.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Multi-site rollup
              </div>
              <p>
                Run several sites, each with its own board and owners, from a single
                account.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Roles &amp; audit trail
              </div>
              <p>
                Admin, manager and viewer access, with every change to a date logged
                and timestamped.
              </p>
            </div>
          </div>

          <div style={{ marginTop: 28 }}>
            <Link href="/dashboard" className="btn">
              Open the live demo dashboard →
            </Link>
          </div>
        </div>
      </section>

      <section className="pad" id="expires">
        <div className="wrap">
          <div className="sec-eyebrow reveal">One register, the whole domain</div>
          <h2 className="reveal">
            In safety &amp; health, everything expires. GED watches all of it.
          </h2>
          <p className="sec-sub reveal">
            Training, equipment, chemicals, permits — each is just an obligation with
            a validity date, an owner and a certificate. One model covers every kind,
            so nothing falls through a gap between systems.
          </p>
          <div className="expires">
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Safety &amp; fire training</span>
              <span className="er">SSM · PSI</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">PPE service life</span>
              <span className="er">harnesses · respirators</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Equipment &amp; ISCIR</span>
              <span className="er">lifting · pressure</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Work-at-height &amp; confined space</span>
              <span className="er">crew authorizations</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Chemical safety sheets</span>
              <span className="er">SDS review</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Electrical verifications</span>
              <span className="er">PRAM</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">ISO 45001 audits</span>
              <span className="er">surveillance cycle</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Insurance &amp; liability</span>
              <span className="er">certificate renewals</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Authorizations &amp; permits</span>
              <span className="er">renewals</span>
            </div>
          </div>
        </div>
      </section>

      <section className="pad" id="how" style={{ background: "var(--paper-2)" }}>
        <div className="wrap">
          <div className="sec-eyebrow reveal">How it works</div>
          <h2 className="reveal">
            From an anxious spreadsheet to a calm board — in an afternoon.
          </h2>
          <div className="steps">
            <div className="step reveal">
              <div className="n">STEP 01</div>
              <h3>Import your list</h3>
              <p>
                Upload the spreadsheet you already keep, or add items by hand. GED
                reads it and builds a live register of every obligation.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">STEP 02</div>
              <h3>See every status</h3>
              <p>
                Each obligation gets a colour — valid, expiring soon, or overdue — on
                one board for the whole site, filtered by area or owner.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">STEP 03</div>
              <h3>Get alerted in time</h3>
              <p>
                Reminders reach the right person 60, 30 and 7 days out, and escalate
                if a renewal slips past its date.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="pad audit" id="audit">
        <div className="wrap audit-grid">
          <div>
            <div className="sec-eyebrow reveal">When the inspector arrives</div>
            <h2 className="reveal">
              Hand over a clean record — instead of scrambling.
            </h2>
            <p className="sec-sub reveal">
              Every obligation carries its certificate, its dates, and a timestamped
              history of who renewed what. Export the whole register as a PDF the
              moment an ITM or audit team asks. The proof is already assembled.
            </p>
          </div>
          <div className="doc reveal">
            <div className="doc-h">
              <span className="dt">Compliance register — Site A</span>
              <span className="dm">
                EXPORTED 2026-07-28
                <br />
                GED · Verumsell SRL
              </span>
            </div>
            <div className="doc-row">
              <span className="dn">Work-at-height authorization — Crew B</span>
              <span className="dd">2026-11-01</span>
              <span className="pill p-ok">VALID</span>
            </div>
            <div className="doc-row">
              <span className="dn">Forklift re-evaluation — V. Pop</span>
              <span className="dd">2027-04-18</span>
              <span className="pill p-ok">VALID</span>
            </div>
            <div className="doc-row">
              <span className="dn">Fire extinguishers — Hall 2</span>
              <span className="dd">2026-08-30</span>
              <span className="pill p-soon">30 DAYS</span>
            </div>
            <div className="doc-row">
              <span className="dn">Overhead crane — ISCIR</span>
              <span className="dd">2026-11-02</span>
              <span className="pill p-ok">VALID</span>
            </div>
            <div className="doc-row">
              <span className="dn">SDS review — solvents store</span>
              <span className="dd">2027-01-15</span>
              <span className="pill p-ok">VALID</span>
            </div>
          </div>
        </div>
      </section>

      <section className="pad" id="security">
        <div className="wrap">
          <div className="sec-eyebrow reveal">Built for trust</div>
          <h2 className="reveal">Compliance data deserves compliant handling.</h2>
          <p className="sec-sub reveal">
            GED holds obligation dates and their certificates, and only the personal
            data a reminder actually needs. Minimisation is the design, not an
            afterthought.
          </p>
          <div className="sec-grid">
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>GDPR by design
              </div>
              <p>
                We store what an obligation is and when it&apos;s due — not sensitive
                detail behind it. Export and right to erasure built in.
              </p>
            </div>
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>EU data residency
              </div>
              <p>Your data stays hosted in the EU. No transfer to third parties, ever.</p>
            </div>
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>Role-based access
              </div>
              <p>
                Admins, managers and viewers see exactly what they should — nothing
                more.
              </p>
            </div>
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>Full audit trail
              </div>
              <p>Every change to a date or record is logged, timestamped and defensible.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="final">
        <div className="wrap">
          <h2>Stop finding out at the inspection.</h2>
          <p>
            Set up your whole site in an afternoon and let GED watch the dates. Early
            access is open now.
          </p>
          <div className="cta">
            <input
              id="email-bottom"
              type="email"
              placeholder="you@company.com"
              aria-label="Work email"
            />
            <button className="btn">Get early access</button>
          </div>
          <div className="reassure">
            <span>
              <i className="dot"></i>RO · DE · EN
            </span>
            <span>
              <i className="dot"></i>Import your existing list
            </span>
            <span>
              <i className="dot"></i>No credit card
            </span>
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <div className="foot-top">
            <div>
              <div className="foot-brand">
                <TagGlyph color="var(--paper)" />
                GED
              </div>
              <p className="foot-tag">
                Get Expiration Date. The safety &amp; health obligations you can&apos;t
                afford to forget — watched, on time.
              </p>
              <div className="foot-made">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/verumsell-logo.png" alt="Verumsell SRL" />
                <span>A Verumsell SRL product</span>
              </div>
            </div>
            <div className="foot-cols">
              <div className="foot-col">
                <b>Product</b>
                <a href="#platform">Platform</a>
                <a href="#expires">What expires</a>
                <a href="#how">How it works</a>
                <a href="#security">Security</a>
              </div>
              <div className="foot-col">
                <b>Company</b>
                <a href="#">Verumsell SRL</a>
                <a href="#">Contact</a>
                <a href="#">Privacy</a>
              </div>
            </div>
          </div>
          <div className="foot-bottom">
            <span>© 2026 Verumsell SRL · Timișoara, Romania</span>
            <span className="mono">getexpirationdate.com</span>
          </div>
        </div>
      </footer>
    </>
  );
}
