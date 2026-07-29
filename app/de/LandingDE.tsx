"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TagGlyph } from "@/components/TagGlyph";
import { LangSwitcher } from "@/components/LangSwitcher";

export default function LandingDE() {
  useEffect(() => {
    document.documentElement.lang = "de";
  }, []);

  useEffect(() => {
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
          label.textContent = "erneuert · gültig bis";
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
          <Link href="/de" className="brand" aria-label="GED — Get Expiration Date, Startseite">
            <TagGlyph />
            GED
          </Link>
          <div className="nav-links">
            <a href="#platform">Plattform</a>
            <a href="#expires">Was abläuft</a>
            <a href="#how">So funktioniert&apos;s</a>
            <a href="#security">Sicherheit</a>
          </div>
          <div className="nav-right">
            <LangSwitcher current="de" />
            <button className="btn" onClick={focusEmail}>
              Frühzugriff sichern
            </button>
          </div>
        </div>
      </nav>

      <header className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Arbeitsschutz-Fristen im Griff</div>
            <h1>
              Behalten Sie jede Pflicht <span className="g">im grünen Bereich.</span>
            </h1>
            <p className="lede">
              GED ist der Live-Radar für die Arbeitsschutz-Pflichten Ihres
              Standorts — Schulungen, PSA, Anlagen, Chemikalien, Genehmigungen.
              Er überwacht jedes Datum, warnt Sie, bevor etwas abläuft, und
              erstellt mit einem Klick ein prüfungsbereites Nachweisdokument.
            </p>
            <div className="cta">
              <input
                id="email-top"
                type="email"
                placeholder="sie@firma.de"
                aria-label="Geschäftliche E-Mail"
              />
              <button className="btn">Frühzugriff sichern</button>
            </div>
            <div className="reassure">
              <span>
                <i className="dot"></i>Keine Kreditkarte nötig
              </span>
              <span>
                <i className="dot"></i>Ihre Liste in wenigen Minuten importiert
              </span>
              <span>
                <i className="dot"></i>GDPR by design · EU-Hosting
              </span>
            </div>
          </div>

          <div className="board reveal" aria-hidden="true">
            <div className="board-head">
              <span className="t">Compliance-Radar — Standort A</span>
              <span className="c">42 Einträge</span>
            </div>
            <div className="chip">
              <span className="sdot s-valid"></span>
              <span>
                <span className="name">Staplerfahrer — Nachschulung</span>
                <br />
                <span className="sub">V. Pop · Schulung</span>
              </span>
              <span className="date">
                2027-04-18<small>gültig bis</small>
              </span>
            </div>
            <div className="chip">
              <span className="sdot s-soon"></span>
              <span>
                <span className="name">Feuerlöscher — Prüfung</span>
                <br />
                <span className="sub">Halle 2 · Brandschutz</span>
              </span>
              <span className="date">
                2026-08-30<small>in 33 Tagen</small>
              </span>
            </div>
            <div className="chip">
              <span className="sdot s-over" id="flipDot"></span>
              <span>
                <span className="name">Genehmigung Arbeiten in der Höhe</span>
                <br />
                <span className="sub">Team B · Genehmigung</span>
              </span>
              <span className="date" id="flipDate">
                2026-07-10<small id="flipLabel">überfällig</small>
              </span>
            </div>
            <div className="chip">
              <span className="sdot s-valid"></span>
              <span>
                <span className="name">Kranbahn — ISCIR-Prüfung</span>
                <br />
                <span className="sub">Bereich 4 · Anlage</span>
              </span>
              <span className="date">
                2026-11-02<small>gültig bis</small>
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="legend">
        <div className="wrap legend-in">
          <span>
            <i className="sdot s-valid"></i> Gültig — mit ausreichend Vorlauf
          </span>
          <span>
            <i className="sdot s-soon"></i> Läuft bald ab — jetzt erneuern
          </span>
          <span>
            <i className="sdot s-over"></i> Überfällig — ein Befund, der nur auf die Prüfung wartet
          </span>
        </div>
      </div>

      <section className="pad platform" id="platform">
        <div className="wrap">
          <div className="sec-eyebrow reveal">Die Plattform</div>
          <h2 className="reveal">Ihr ganzer Standort auf einer Übersicht.</h2>
          <p className="sec-sub reveal">
            Jede Pflicht, farblich nach Status markiert, filterbar nach
            Bereich, Verantwortlichem oder Typ. Das öffnet eine
            EHS-Verantwortliche montags morgens — statt einer Excel-Tabelle,
            der niemand mehr traut.
          </p>

          <div className="appwin reveal">
            <div className="appbar">
              <span className="dots">
                <i></i>
                <i></i>
                <i></i>
              </span>
              <span className="url">app.getexpirationdate.com/site-a</span>
              <span className="who">EHS-Manager · Standort A</span>
            </div>
            <div className="appbody">
              <div className="stats">
                <div className="stat v">
                  <div className="num">38</div>
                  <div className="lab">Gültig — mit ausreichend Vorlauf</div>
                </div>
                <div className="stat s">
                  <div className="num">6</div>
                  <div className="lab">Laufen in den nächsten 60 Tagen ab</div>
                </div>
                <div className="stat o">
                  <div className="num">2</div>
                  <div className="lab">Überfällig — jetzt handeln</div>
                </div>
              </div>
              <div className="tabrow">
                <span className="tab on">Alle</span>
                <span className="tab">Schulungen</span>
                <span className="tab">Ausrüstung</span>
                <span className="tab">PSA</span>
                <span className="tab">Chemikalien</span>
                <span className="tab">Genehmigungen</span>
              </div>
              <div className="trow head">
                <span>Pflicht</span>
                <span className="cell">Bereich</span>
                <span className="cell">Gültig bis</span>
                <span>Status</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Genehmigung Arbeiten in der Höhe</span>
                  <br />
                  <span className="on-sub">Team B · Genehmigung</span>
                </span>
                <span className="cell">Instandhaltung</span>
                <span className="cell dt">2026-07-10</span>
                <span className="pill p-over">ÜBERFÄLLIG</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Feuerlöscher — Prüfung</span>
                  <br />
                  <span className="on-sub">Halle 2 · Brandschutz</span>
                </span>
                <span className="cell">Facility Management</span>
                <span className="cell dt">2026-08-30</span>
                <span className="pill p-soon">33 TAGE</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Absturzsicherungs-Gurte ×12</span>
                  <br />
                  <span className="on-sub">PSA-Nutzungsdauer</span>
                </span>
                <span className="cell">Instandhaltung</span>
                <span className="cell dt">2026-09-15</span>
                <span className="pill p-soon">49 TAGE</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Staplerfahrer — Nachschulung</span>
                  <br />
                  <span className="on-sub">V. Pop · Schulung</span>
                </span>
                <span className="cell">Logistik</span>
                <span className="cell dt">2027-04-18</span>
                <span className="pill p-ok">GÜLTIG</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">SDB-Prüfung — Lösungsmittellager</span>
                  <br />
                  <span className="on-sub">Chemikaliensicherheit</span>
                </span>
                <span className="cell">EHS</span>
                <span className="cell dt">2027-01-15</span>
                <span className="pill p-ok">GÜLTIG</span>
              </div>
            </div>
          </div>

          <div className="caps">
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Live-Radar-Dashboard
              </div>
              <p>
                Jede Pflicht auf einer Übersicht, farblich markiert: gültig,
                bald ablaufend oder überfällig. Filterbar nach Bereich,
                Verantwortlichem oder Typ.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Eskalierende Erinnerungen
              </div>
              <p>
                Benachrichtigungen 60, 30 und 7 Tage vorher an den
                Verantwortlichen — mit Eskalation, wenn eine Erneuerung die
                Frist überschreitet.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Prüfungsexport mit einem Klick
              </div>
              <p>
                Ein zeitgestempeltes PDF-Register mit dem Nachweisdokument zu
                jedem Punkt — bereit für jede Kontrolle.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Excel-Import
              </div>
              <p>
                Laden Sie Ihre bestehende Liste hoch. GED liest sie ein und
                erstellt in wenigen Minuten Ihr Live-Register.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Mehrere Standorte im Überblick
              </div>
              <p>
                Verwalten Sie mehrere Standorte, jeder mit eigener Übersicht
                und eigenen Verantwortlichen, über ein einziges Konto.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Rollen &amp; Prüfprotokoll
              </div>
              <p>
                Zugriff als Administrator, Manager oder Betrachter — jede
                Änderung an einem Datum wird protokolliert und
                zeitgestempelt.
              </p>
            </div>
          </div>

          <div style={{ marginTop: 28 }}>
            <Link href="/dashboard" className="btn">
              Live-Demo-Dashboard öffnen →
            </Link>
          </div>
        </div>
      </section>

      <section className="pad" id="expires">
        <div className="wrap">
          <div className="sec-eyebrow reveal">Ein Register, das gesamte Feld</div>
          <h2 className="reveal">
            Im Arbeitsschutz läuft alles irgendwann ab. GED behält alles im Blick.
          </h2>
          <p className="sec-sub reveal">
            Schulungen, Ausrüstung, Chemikalien, Genehmigungen — jede ist
            einfach eine Pflicht mit einem Gültigkeitsdatum, einem
            Verantwortlichen und einem Nachweis. Ein einziges Modell deckt
            jede Art ab, sodass nichts mehr zwischen verschiedenen Systemen
            verloren geht.
          </p>
          <div className="expires">
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Arbeits- und Brandschutzschulung</span>
              <span className="er">Arbeitsschutz · Brandschutz</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">PSA-Nutzungsdauer</span>
              <span className="er">Gurte · Atemschutzmasken</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Anlagen &amp; ISCIR-Prüfung</span>
              <span className="er">Hebetechnik · Druckgeräte</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Arbeiten in der Höhe &amp; in engen Räumen</span>
              <span className="er">Teamgenehmigungen</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Sicherheitsdatenblätter</span>
              <span className="er">SDB-Prüfung</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Elektroprüfungen</span>
              <span className="er">Erdung &amp; Blitzschutz</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">ISO-45001-Audits</span>
              <span className="er">Überwachungszyklus</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Versicherung &amp; Haftung</span>
              <span className="er">Zertifikatserneuerungen</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Genehmigungen &amp; Erlaubnisse</span>
              <span className="er">Erneuerungen</span>
            </div>
          </div>
        </div>
      </section>

      <section className="pad" id="how" style={{ background: "var(--paper-2)" }}>
        <div className="wrap">
          <div className="sec-eyebrow reveal">So funktioniert&apos;s</div>
          <h2 className="reveal">
            Von einer nervenaufreibenden Excel-Tabelle zu einer ruhigen
            Übersicht — an einem Nachmittag.
          </h2>
          <div className="steps">
            <div className="step reveal">
              <div className="n">SCHRITT 01</div>
              <h3>Liste importieren</h3>
              <p>
                Laden Sie Ihre bestehende Excel-Tabelle hoch oder erfassen
                Sie Einträge manuell. GED liest sie ein und erstellt ein
                Live-Register jeder Pflicht.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">SCHRITT 02</div>
              <h3>Jeden Status im Blick</h3>
              <p>
                Jede Pflicht bekommt eine Farbe — gültig, läuft bald ab oder
                überfällig — auf einer Übersicht für den ganzen Standort,
                filterbar nach Bereich oder Verantwortlichem.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">SCHRITT 03</div>
              <h3>Rechtzeitig benachrichtigt werden</h3>
              <p>
                Erinnerungen erreichen die richtige Person 60, 30 und 7 Tage
                vorher und eskalieren, wenn eine Erneuerung die Frist
                überschreitet.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="pad audit" id="audit">
        <div className="wrap audit-grid">
          <div>
            <div className="sec-eyebrow reveal">Wenn die Kontrolle kommt</div>
            <h2 className="reveal">
              Ein sauberes Register übergeben — statt in Panik zu geraten.
            </h2>
            <p className="sec-sub reveal">
              Jede Pflicht trägt ihren Nachweis, ihre Daten und eine
              zeitgestempelte Historie, wer was erneuert hat. Exportieren Sie
              das gesamte Register als PDF, sobald eine Behörde oder ein
              Audit-Team danach fragt. Der Nachweis liegt schon bereit.
            </p>
          </div>
          <div className="doc reveal">
            <div className="doc-h">
              <span className="dt">Compliance-Register — Standort A</span>
              <span className="dm">
                EXPORTIERT 2026-07-28
                <br />
                GED · Verumsell SRL
              </span>
            </div>
            <div className="doc-row">
              <span className="dn">Genehmigung Arbeiten in der Höhe — Team B</span>
              <span className="dd">2026-11-01</span>
              <span className="pill p-ok">GÜLTIG</span>
            </div>
            <div className="doc-row">
              <span className="dn">Staplerfahrer-Nachschulung — V. Pop</span>
              <span className="dd">2027-04-18</span>
              <span className="pill p-ok">GÜLTIG</span>
            </div>
            <div className="doc-row">
              <span className="dn">Feuerlöscher — Halle 2</span>
              <span className="dd">2026-08-30</span>
              <span className="pill p-soon">30 TAGE</span>
            </div>
            <div className="doc-row">
              <span className="dn">Kranbahn — ISCIR</span>
              <span className="dd">2026-11-02</span>
              <span className="pill p-ok">GÜLTIG</span>
            </div>
            <div className="doc-row">
              <span className="dn">SDB-Prüfung — Lösungsmittellager</span>
              <span className="dd">2027-01-15</span>
              <span className="pill p-ok">GÜLTIG</span>
            </div>
          </div>
        </div>
      </section>

      <section className="pad" id="security">
        <div className="wrap">
          <div className="sec-eyebrow reveal">Für Vertrauen gebaut</div>
          <h2 className="reveal">Compliance-Daten verdienen einen konformen Umgang.</h2>
          <p className="sec-sub reveal">
            GED speichert Fälligkeitsdaten und die zugehörigen Nachweise —
            sowie nur die personenbezogenen Daten, die eine Erinnerung
            tatsächlich braucht. Datenminimierung ist Teil des Designs, kein
            nachträglicher Gedanke.
          </p>
          <div className="sec-grid">
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>GDPR by design
              </div>
              <p>
                Wir speichern, was eine Pflicht ist und wann sie fällig wird —
                nicht die sensiblen Details dahinter. Export und Recht auf
                Löschung sind von Anfang an eingebaut.
              </p>
            </div>
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>EU-Datenstandort
              </div>
              <p>Ihre Daten bleiben in der EU gehostet. Keine Weitergabe an Dritte — niemals.</p>
            </div>
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>Rollenbasierter Zugriff
              </div>
              <p>
                Administratoren, Manager und Betrachter sehen genau das, was
                sie sollen — nicht mehr.
              </p>
            </div>
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>Lückenloses Prüfprotokoll
              </div>
              <p>Jede Änderung an einem Datum oder Eintrag wird protokolliert, zeitgestempelt und ist belastbar nachweisbar.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="final">
        <div className="wrap">
          <h2>Nicht erst bei der Kontrolle davon erfahren.</h2>
          <p>
            Richten Sie Ihren gesamten Standort an einem Nachmittag ein und
            lassen Sie GED die Fristen überwachen. Der Frühzugriff ist ab
            sofort offen.
          </p>
          <div className="cta">
            <input
              id="email-bottom"
              type="email"
              placeholder="sie@firma.de"
              aria-label="Geschäftliche E-Mail"
            />
            <button className="btn">Frühzugriff sichern</button>
          </div>
          <div className="reassure">
            <span>
              <i className="dot"></i>RO · DE · EN
            </span>
            <span>
              <i className="dot"></i>Ihre bestehende Liste importieren
            </span>
            <span>
              <i className="dot"></i>Keine Kreditkarte nötig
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
                Get Expiration Date. Die Arbeitsschutz-Pflichten, die Sie sich
                nicht leisten können zu vergessen — überwacht, pünktlich.
              </p>
              <div className="foot-made">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/verumsell-logo.png" alt="Verumsell SRL" />
                <span>Ein Produkt von Verumsell SRL</span>
              </div>
            </div>
            <div className="foot-cols">
              <div className="foot-col">
                <b>Produkt</b>
                <a href="#platform">Plattform</a>
                <a href="#expires">Was abläuft</a>
                <a href="#how">So funktioniert&apos;s</a>
                <a href="#security">Sicherheit</a>
              </div>
              <div className="foot-col">
                <b>Unternehmen</b>
                <a href="#">Verumsell SRL</a>
                <a href="#">Kontakt</a>
                <a href="#">Datenschutz</a>
              </div>
            </div>
          </div>
          <div className="foot-bottom">
            <span>© 2026 Verumsell SRL · Timișoara, Rumänien</span>
            <span className="mono">getexpirationdate.com</span>
          </div>
        </div>
      </footer>
    </>
  );
}
