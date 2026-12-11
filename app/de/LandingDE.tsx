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
            <a href="#setup">Einrichtung</a>
            <a href="#expires">Was abläuft</a>
            <a href="#documents">Dokumente</a>
            <a href="#security">Sicherheit</a>
          </div>
          <div className="nav-right">
            <LangSwitcher current="de" />
            <Link href="/login">Anmelden</Link>
            <Link href="/demo-de">Demo</Link>
            <Link href="/de/sandbox">Sandbox</Link>
            <a className="btn" href="mailto:contact@verumsell.com">
              Frühzugriff sichern
            </a>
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
              Sagen Sie GED, was Ihr Standort macht. Er erstellt das
              vollständige Pflichtenregister für Arbeitsschutz, dem Sie
              tatsächlich unterliegen — mit der Rechtsgrundlage in jeder Zeile
              — überwacht anschließend jede Frist, liest die Verlängerung vom
              hochgeladenen Zertifikat ab und entwirft die Unterlagen, die die
              Aufsichtsbehörde verlangt.
            </p>
            <div className="cta">
              <input
                id="email-top"
                type="email"
                placeholder="sie@firma.de"
                aria-label="Geschäftliche E-Mail"
              />
              <Link href="/demo-de" className="btn">Demo-Register ansehen</Link>
            </div>
            {/* Auch mobil erreichbar, wo die Navigation ihre Textlinks ablegt. */}
            <Link className="more-link" href="/de/sandbox">
              oder direkt in der Sandbox ausprobieren, ohne Konto →
            </Link>
            <div className="reassure">
              <span>
                <i className="dot"></i>Register in zehn Fragen erstellt
              </span>
              <span>
                <i className="dot"></i>Ihre Excel-Liste in wenigen Minuten importiert
              </span>
              <span>
                <i className="dot"></i>GDPR by design · EU-Hosting
              </span>
            </div>
          </div>

          <div className="board reveal" aria-hidden="true">
            <div className="board-head">
              <span className="t">Compliance-Radar — Standort A</span>
              <span className="c">33 Einträge</span>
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

      <section className="pad" id="setup">
        <div className="wrap">
          <div className="eyebrow-row reveal">
            <div className="sec-eyebrow">Einrichtung</div>
          </div>
          <h2 className="reveal">Sie beginnen nicht mit einer leeren Tabelle.</h2>
          <p className="sec-sub reveal">
            Zehn Fragen zu Ihrem Standort — was Sie herstellen, wie viele
            Beschäftigte, welche Anlagen und Chemikalien vor Ort sind. GED
            liefert die Pflichten, die für Sie gelten, jede mit
            Rechtsgrundlage, Prüfzyklus und einem vorgeschlagenen
            Verantwortlichen. Übernehmen, bearbeiten oder entfernen Sie jede
            Zeile einzeln.
          </p>

          <div className="build reveal">
            <div className="qa">
              <div className="qa-row">
                <span className="ql">Branche</span>
                <span className="qv">Metallverarbeitung</span>
              </div>
              <div className="qa-row">
                <span className="ql">Beschäftigte</span>
                <span className="qv">80</span>
              </div>
              <div className="qa-row">
                <span className="ql">Standorte</span>
                <span className="qv">1 · München</span>
              </div>
              <div className="qa-row">
                <span className="ql">Anlagen</span>
                <span className="qv">Kranbahn · Gabelstapler · Abkantpresse</span>
              </div>
              <div className="qa-row">
                <span className="ql">Chemikalien</span>
                <span className="qv">Lösungsmittel · Schweißgas</span>
              </div>
              <div className="qa-row">
                <span className="ql">Arbeiten in der Höhe</span>
                <span className="qv">Ja</span>
              </div>
              <div className="btn" style={{ width: "100%", textAlign: "center", marginTop: 18, cursor: "default", pointerEvents: "none" }}>
                Mein Register erstellen
              </div>
            </div>

            <div className="gen">
              <div className="gen-head">32 Pflichten · in 4s erstellt</div>
              <div className="gen-row">
                <span className="gn">Unterweisung nach ArbSchG — Produktion</span>
                <span className="legalpill">ArbSchG §12</span>
              </div>
              <div className="gen-row">
                <span className="gn">Kranbahn — Prüfung nach BetrSichV</span>
                <span className="legalpill">BetrSichV</span>
              </div>
              <div className="gen-row">
                <span className="gn">Elektroprüfung ortsfester Anlagen</span>
                <span className="legalpill">DGUV V3</span>
              </div>
              <div className="gen-row">
                <span className="gn">Absturzsicherung — Nutzungsdauer</span>
                <span className="legalpill">EN 365</span>
              </div>
              <div className="gen-row">
                <span className="gn">Gefahrstofflager — Unterweisung</span>
                <span className="legalpill">GefStoffV §14</span>
              </div>
              <div className="gen-more">+ 27 weitere · in der App scrollen</div>
            </div>
          </div>

          <div className="caps">
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Aus einem kuratierten Katalog
              </div>
              <p>
                Jede Pflicht verweist auf eine echte, von uns von Hand
                gepflegte Rechtsgrundlage, je Land. Das Modell ordnet Ihren
                Standort dem Katalog zu; es erfindet nie einen Paragrafen.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Ihnen zur Korrektur
              </div>
              <p>
                Das Register ist ein Ausgangspunkt, kein Urteil. Übernehmen,
                bearbeiten oder entfernen Sie jede Zeile, bevor sie aktiv
                wird.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>RO und DE, nativ
              </div>
              <p>
                Die rumänischen und deutschen Pflichtenkataloge werden
                getrennt gepflegt, in der Sprache der jeweils zuständigen
                Behörde.
              </p>
            </div>
          </div>
        </div>
      </section>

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
                Laden Sie Ihre bestehende Liste hoch. GED liest die Spalten
                ein, ordnet sie zu und erstellt Ihr Live-Register.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Mehrere Standorte im Überblick
                <span className="badge-soon">Frühzugriff</span>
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
            <Link href="/demo-de" className="btn">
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
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Lieferantennachweise</span>
              <span className="er">ISO 14001 · Versicherung · Zulassungen</span>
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
              <h3>Zehn Fragen beantworten.</h3>
              <p>
                GED erstellt das Register der Pflichten, denen Ihr Standort
                tatsächlich unterliegt, mit der Rechtsgrundlage in jeder
                Zeile. Oder importieren Sie die Excel-Tabelle, die Sie bereits
                führen.
              </p>
            </div>
            <div className="step reveal">
              <div className="eyebrow-row">
                <div className="n">SCHRITT 02</div>
              </div>
              <h3>Zertifikate hochladen.</h3>
              <p>
                Laden Sie das PDF oder ein Foto hoch. GED liest das
                Gültigkeitsdatum vom Dokument ab und füllt den Eintrag aus —
                Sie prüfen, statt zu tippen.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">SCHRITT 03</div>
              <h3>Jeden Status im Blick.</h3>
              <p>
                Eine Übersicht für den ganzen Standort: gültig, läuft bald ab,
                überfällig. Filterbar nach Bereich, Verantwortlichem oder Typ.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">SCHRITT 04</div>
              <h3>Rechtzeitig benachrichtigt werden.</h3>
              <p>
                Erinnerungen erreichen die richtige Person 60, 30 und 7 Tage
                vorher und eskalieren an den Verantwortlichen, wenn eine
                Erneuerung die Frist überschreitet.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="pad" id="documents" style={{ background: "var(--paper-2)" }}>
        <div className="wrap">
          <div className="eyebrow-row reveal">
            <div className="sec-eyebrow">Dokumente</div>
          </div>
          <h2 className="reveal">
            Die Unterlagen entwerfen sich selbst — und tragen sich selbst in
            den Kalender ein.
          </h2>
          <p className="sec-sub reveal">
            Betriebsanweisungen, Betriebsanweisungen nach GefStoffV,
            Unterweisungsthemen, Gefährdungsbeurteilungs-Gerüste. GED entwirft
            sie aus Ihrem Register, in Ihrer Sprache, mit Bezug auf Ihre
            Anlagen. Jedes erstellte Dokument kehrt mit einem eigenen
            Prüftermin ins Register zurück, damit die dieses Jahr
            unterschriebene Akte nicht still und leise veraltet.
          </p>

          <div className="docs-grid reveal">
            <div className="doc">
              <div className="doc-h">
                <span className="dt">Betriebsanweisung — Arbeiten in der Höhe</span>
                <span className="dm">
                  STANDORT A · MÜNCHEN
                  <br />
                  ERSTELLT 2026-08-03
                  <br />
                  ARBSCHG §12
                </span>
              </div>
              <div className="draftbar">ENTWURF · ZUR PRÜFUNG UND FREIGABE</div>
              <div className="doc-row">
                <span className="dn">1. Anwendungsbereich</span>
              </div>
              <div className="doc-row">
                <span className="dn">2. Persönliche Schutzausrüstung</span>
              </div>
              <div className="doc-row">
                <span className="dn">3. Prüfung der Anschlagpunkte</span>
              </div>
              <div className="doc-row">
                <span className="dn">4. Unterweisung und Befähigung der Beschäftigten</span>
              </div>
              <div className="gen-more">→ als Pflicht erfasst · Prüfung fällig 2027-08-03</div>
            </div>

            <div className="docs-list">
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Betriebsanweisungen</span>
                <span className="er">je Tätigkeit &amp; Anlage</span>
              </div>
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Betriebsanweisungen nach GefStoffV</span>
                <span className="er">Gefahrstoffe</span>
              </div>
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Unterweisungsthemen &amp; -nachweise</span>
                <span className="er">wiederkehrend</span>
              </div>
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Gefährdungsbeurteilung — Gerüst</span>
                <span className="er">Ausgangspunkt, kein Urteil</span>
              </div>
              <div className="ex reveal">
                <i className="ed"></i>
                <span className="en">Erinnerungs- und Eskalationsschreiben</span>
                <span className="er">an Verantwortliche</span>
              </div>
            </div>
          </div>

          <p className="legalnote reveal">
            GED entwirft. GED zertifiziert nicht. Jedes erstellte Dokument ist
            ein Entwurf zur Prüfung und Freigabe durch Ihre eigene Fachkraft
            für Arbeitssicherheit oder externe Sicherheitsfachkraft — diese
            Verantwortung bleibt dort, wo das Gesetz sie hinlegt.
          </p>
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
              Audit-Team danach fragt. Der Nachweis liegt schon bereit. Jede
              Datumsänderung, jedes hochgeladene Zertifikat und jedes
              erstellte Dokument trägt einen Zeitstempel und einen Akteur —
              eine lückenlose Historie, keinen Ordner, den jemand am Vorabend
              aufgeräumt hat.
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
            <div className="doc-row">
              <span className="dn">Nachweise angehängt · SHA-256-verifiziert</span>
              <span className="dd">12 Dateien</span>
            </div>
            <div className="doc-row">
              <span className="dn">Erstellte Dokumente · unterzeichnet und datiert</span>
              <span className="dd">4 Dateien</span>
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
                <i className="k"></i>Wie die KI eingehegt ist
              </div>
              <p>
                Das Modell ordnet Ihren Standort einem von uns von Hand
                gepflegten Rechtskatalog zu — es erzeugt nie eine
                Rechtsgrundlage selbst. Entwürfe bleiben Entwürfe, bis eine
                Fachkraft sie freigibt. Ihre Daten werden nie zum Training
                fremder Modelle verwendet.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="final">
        <div className="wrap">
          <h2>Nicht erst bei der Kontrolle davon erfahren.</h2>
          <p>
            Öffnen Sie das Demo-Register und sehen Sie das Jahr eines echten
            Standorts — 32 Pflichten, drei davon bereits rot.
          </p>
          <div className="cta">
            <Link href="/demo-de" className="btn">Demo-Register ansehen</Link>
          </div>
          <div className="cta">
            <input
              id="email-bottom"
              type="email"
              placeholder="sie@firma.de"
              aria-label="Geschäftliche E-Mail"
            />
            <a className="btn" href="mailto:contact@verumsell.com">Frühzugriff sichern</a>
          </div>
          <div className="reassure">
            <span>
              <i className="dot"></i>EU-Hosting · GDPR by design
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
            <LangSwitcher current="de" variant="dark" />
          </div>
        </div>
      </footer>
    </>
  );
}
