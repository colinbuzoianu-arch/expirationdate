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
            <a href="#setup">Set-up</a>
            <a href="#expires">What expires</a>
            <a href="#documents">Documents</a>
            <a href="#security">Security</a>
          </div>
          <div className="nav-right">
            <LangSwitcher current="en" />
            <Link href="/login">Log in</Link>
            <Link href="/demo">Demo</Link>
            <Link href="/en/sandbox">Sandbox</Link>
            <a className="btn" href="mailto:contact@verumsell.com">
              Get early access
            </a>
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
              Tell GED what your site does. It builds the full register of safety
              &amp; health obligations you&apos;re actually subject to — with the
              legal basis on every line — then watches every date, reads the
              renewal off the certificate you upload, and drafts the paperwork the
              inspector asks for.
            </p>
            <div className="cta">
              <input
                id="email-top"
                type="email"
                placeholder="you@company.com"
                aria-label="Work email"
              />
              <Link href="/demo" className="btn">See the demo register</Link>
            </div>
            {/* Reachable on mobile too, where the nav drops its text links. */}
            <Link className="more-link" href="/en/sandbox">
              or try the sandbox yourself — no account →
            </Link>
            <div className="reassure">
              <span>
                <i className="dot"></i>Register built in ten questions
              </span>
              <span>
                <i className="dot"></i>Import your spreadsheet in minutes
              </span>
              <span>
                <i className="dot"></i>GDPR by design · EU-hosted
              </span>
            </div>
          </div>

          <div className="board reveal" aria-hidden="true">
            <div className="board-head">
              <span className="t">Compliance radar — Site A</span>
              <span className="c">33 items</span>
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

      <section className="pad" id="setup">
        <div className="wrap">
          <div className="eyebrow-row reveal">
            <div className="sec-eyebrow">Set-up</div>
          </div>
          <h2 className="reveal">You don&apos;t start with an empty table.</h2>
          <p className="sec-sub reveal">
            Ten questions about your site — what you make, how many people, what
            equipment and chemicals are on the floor. GED returns the obligations
            that apply to you, each with its legal basis, its cycle and a suggested
            owner. Accept, edit, or drop them line by line.
          </p>

          <div className="build reveal">
            <div className="qa">
              <div className="qa-row">
                <span className="ql">Industry</span>
                <span className="qv">Metal fabrication</span>
              </div>
              <div className="qa-row">
                <span className="ql">Headcount</span>
                <span className="qv">80</span>
              </div>
              <div className="qa-row">
                <span className="ql">Sites</span>
                <span className="qv">1 · Timiș</span>
              </div>
              <div className="qa-row">
                <span className="ql">Equipment</span>
                <span className="qv">Overhead crane · forklifts · press brake</span>
              </div>
              <div className="qa-row">
                <span className="ql">Chemicals</span>
                <span className="qv">Solvents · welding gas</span>
              </div>
              <div className="qa-row">
                <span className="ql">Work at height</span>
                <span className="qv">Yes</span>
              </div>
              <div className="btn" style={{ width: "100%", textAlign: "center", marginTop: 18, cursor: "default", pointerEvents: "none" }}>
                Build my register
              </div>
            </div>

            <div className="gen">
              <div className="gen-head">34 obligations · generated in 4s</div>
              <div className="gen-row">
                <span className="gn">Instruire periodică SSM — production</span>
                <span className="legalpill">HG 1425/2006</span>
              </div>
              <div className="gen-row">
                <span className="gn">Overhead crane — ISCIR periodic revision</span>
                <span className="legalpill">PT R1-2010</span>
              </div>
              <div className="gen-row">
                <span className="gn">Electrical installation verification (PRAM)</span>
                <span className="legalpill">I7/2011</span>
              </div>
              <div className="gen-row">
                <span className="gn">Fall-arrest harness — service life</span>
                <span className="legalpill">EN 365</span>
              </div>
              <div className="gen-row">
                <span className="gn">Solvent store — SDS review</span>
                <span className="legalpill">REACH art. 31</span>
              </div>
              <div className="gen-more">+ 29 more · scroll in the app</div>
            </div>
          </div>

          <div className="caps">
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Built from a curated catalogue
              </div>
              <p>
                Every obligation traces to a real legal reference we maintain by
                hand, per country. The model maps your site to the catalogue; it
                never invents an article number.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Yours to correct
              </div>
              <p>
                The register is a starting point, not a verdict. Accept, edit or
                drop each line before it goes live.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>RO and DE, natively
              </div>
              <p>
                Romanian and German obligation sets are maintained separately, in
                the language of the authority that issues them.
              </p>
            </div>
          </div>
        </div>
      </section>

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
                Upload the list you already keep. GED reads the columns, maps them,
                and builds your live register.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Multi-site rollup
                <span className="badge-soon">Early access</span>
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
            <Link href="/demo" className="btn">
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
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Supplier certificates</span>
              <span className="er">ISO 14001 · insurance · authorizations</span>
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
              <h3>Answer ten questions.</h3>
              <p>
                GED builds the register of obligations your site is actually
                subject to, with the legal basis on each line. Or import the
                spreadsheet you already keep.
              </p>
            </div>
            <div className="step reveal">
              <div className="eyebrow-row">
                <div className="n">STEP 02</div>
              </div>
              <h3>Drop in your certificates.</h3>
              <p>
                Upload the PDF or a photo. GED reads the validity date off the
                document and fills the record — you check it, not type it.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">STEP 03</div>
              <h3>See every status.</h3>
              <p>
                One board for the whole site: valid, expiring soon, overdue.
                Filter by area, owner or type.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">STEP 04</div>
              <h3>Get alerted in time.</h3>
              <p>
                Reminders reach the right person 60, 30 and 7 days out, and
                escalate to the owner if a renewal slips past its date.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="pad" id="documents" style={{ background: "var(--paper-2)" }}>
        <div className="wrap">
          <div className="eyebrow-row reveal">
            <div className="sec-eyebrow">Documents</div>
          </div>
          <h2 className="reveal">
            The paperwork drafts itself — then puts itself on the calendar.
          </h2>
          <p className="sec-sub reveal">
            Own safety instructions, chemical instruction sheets, training topics,
            risk assessment scaffolding. GED drafts them from your register, in
            your language, referencing your equipment. Every document it produces
            comes back into the register with its own review date, so the file
            you signed this year can&apos;t quietly go stale.
          </p>

          <div className="docs-grid reveal">
            <div className="doc">
              <div className="doc-h">
                <span className="dt">Instrucțiune proprie SSM — lucru la înălțime</span>
                <span className="dm">
                  SITE A · TIMIȘ
                  <br />
                  GENERATED 2026-08-03
                  <br />
                  HG 1425/2006 ART. 15
                </span>
              </div>
              <div className="draftbar">DRAFT · FOR REVIEW AND SIGN-OFF</div>
              <div className="doc-row">
                <span className="dn">1. Domeniu de aplicare</span>
              </div>
              <div className="doc-row">
                <span className="dn">2. Echipament individual de protecție</span>
              </div>
              <div className="doc-row">
                <span className="dn">3. Verificarea punctelor de ancorare</span>
              </div>
              <div className="doc-row">
                <span className="dn">4. Instruirea și autorizarea lucrătorilor</span>
              </div>
              <div className="gen-more">→ tracked as obligation · review due 2027-08-03</div>
            </div>

            <div className="docs-list">
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Own safety instructions</span>
                <span className="er">Instrucțiuni proprii SSM</span>
              </div>
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Chemical instruction sheets</span>
                <span className="er">Fișe de instruire chimică</span>
              </div>
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Training topics &amp; records</span>
                <span className="er">Tematici și fișe de instruire</span>
              </div>
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Risk assessment scaffolding</span>
                <span className="er">Structura evaluării de riscuri</span>
              </div>
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Renewal and escalation letters</span>
                <span className="er">Notificări de reînnoire</span>
              </div>
            </div>
          </div>

          <p className="legalnote reveal">
            GED drafts. It does not certify. Every generated document is a draft
            for review and sign-off by your own competent person or external
            prevention service — that responsibility stays where the law puts it.
          </p>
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
              Every date change, every uploaded certificate and every generated
              document carries a timestamp and an actor — an immutable trail, not
              a folder someone tidied up the night before.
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
            <div className="doc-row">
              <span className="dn">Evidence attached · SHA-256 verified</span>
              <span className="dd">12 files</span>
            </div>
            <div className="doc-row">
              <span className="dn">Generated documents · signed and dated</span>
              <span className="dd">4 files</span>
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
                <i className="k"></i>How the AI is fenced in
              </div>
              <p>
                The model maps your site to a legal catalogue we curate by hand —
                it never generates a legal reference. Drafts are drafts until a
                competent person signs them. Your data is never used to train
                anyone&apos;s model.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="final">
        <div className="wrap">
          <h2>Stop finding out at the inspection.</h2>
          <p>
            Open the demo register and see a real site&apos;s year — 34
            obligations, three of them already red.
          </p>
          <div className="cta">
            <Link href="/demo" className="btn">See the demo register</Link>
          </div>
          <div className="cta">
            <input
              id="email-bottom"
              type="email"
              placeholder="you@company.com"
              aria-label="Work email"
            />
            <a className="btn" href="mailto:contact@verumsell.com">Get early access</a>
          </div>
          <div className="reassure">
            <span>
              <i className="dot"></i>EU-hosted · GDPR by design
            </span>
            <span>
              <i className="dot"></i>RO · DE · EN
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
            <LangSwitcher current="en" variant="dark" />
          </div>
        </div>
      </footer>
    </>
  );
}
