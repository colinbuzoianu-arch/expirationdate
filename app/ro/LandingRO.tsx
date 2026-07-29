"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TagGlyph } from "@/components/TagGlyph";
import { LangSwitcher } from "@/components/LangSwitcher";

export default function LandingRO() {
  useEffect(() => {
    document.documentElement.lang = "ro";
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
          label.textContent = "reînnoit · valabil până la";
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
          <Link href="/ro" className="brand" aria-label="GED — Get Expiration Date, acasă">
            <TagGlyph />
            GED
          </Link>
          <div className="nav-links">
            <a href="#platform">Platformă</a>
            <a href="#expires">Ce expiră</a>
            <a href="#how">Cum funcționează</a>
            <a href="#security">Securitate</a>
          </div>
          <div className="nav-right">
            <LangSwitcher current="ro" />
            <button className="btn" onClick={focusEmail}>
              Solicită acces anticipat
            </button>
          </div>
        </div>
      </nav>

      <header className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Conformitate SSM, la timp</div>
            <h1>
              Păstrează fiecare obligație <span className="g">pe verde.</span>
            </h1>
            <p className="lede">
              GED este radarul live al termenelor pentru obligațiile de sănătate
              și securitate în muncă ale site-ului tău — instruiri, echipamente
              de protecție, utilaje, substanțe chimice, autorizații. Urmărește
              fiecare dată, te alertează înainte ca ceva să expire și generează
              un registru gata de audit dintr-un singur clic.
            </p>
            <div className="cta">
              <input
                id="email-top"
                type="email"
                placeholder="tu@companie.ro"
                aria-label="Email de serviciu"
              />
              <button className="btn">Solicită acces anticipat</button>
            </div>
            <div className="reassure">
              <span>
                <i className="dot"></i>Fără card bancar
              </span>
              <span>
                <i className="dot"></i>Îți imporți lista în câteva minute
              </span>
              <span>
                <i className="dot"></i>GDPR by design · găzduit în UE
              </span>
            </div>
          </div>

          <div className="board reveal" aria-hidden="true">
            <div className="board-head">
              <span className="t">Radar de conformitate — Locația A</span>
              <span className="c">42 elemente</span>
            </div>
            <div className="chip">
              <span className="sdot s-valid"></span>
              <span>
                <span className="name">Operator stivuitor — reevaluare</span>
                <br />
                <span className="sub">V. Pop · instruire</span>
              </span>
              <span className="date">
                2027-04-18<small>valabil până la</small>
              </span>
            </div>
            <div className="chip">
              <span className="sdot s-soon"></span>
              <span>
                <span className="name">Stingătoare de incendiu — verificare</span>
                <br />
                <span className="sub">Hala 2 · PSI</span>
              </span>
              <span className="date">
                2026-08-30<small>în 33 de zile</small>
              </span>
            </div>
            <div className="chip">
              <span className="sdot s-over" id="flipDot"></span>
              <span>
                <span className="name">Autorizație lucru la înălțime</span>
                <br />
                <span className="sub">Echipa B · autorizație</span>
              </span>
              <span className="date" id="flipDate">
                2026-07-10<small id="flipLabel">restanță</small>
              </span>
            </div>
            <div className="chip">
              <span className="sdot s-valid"></span>
              <span>
                <span className="name">Pod rulant — revizie ISCIR</span>
                <br />
                <span className="sub">Zona 4 · echipament</span>
              </span>
              <span className="date">
                2026-11-02<small>valabil până la</small>
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="legend">
        <div className="wrap legend-in">
          <span>
            <i className="sdot s-valid"></i> Valabil — cu timp suficient înainte
          </span>
          <span>
            <i className="sdot s-soon"></i> Expiră curând — reînnoiește acum
          </span>
          <span>
            <i className="sdot s-over"></i> Restanță — o neconformitate care așteaptă să se întâmple
          </span>
        </div>
      </div>

      <section className="pad platform" id="platform">
        <div className="wrap">
          <div className="sec-eyebrow reveal">Platforma</div>
          <h2 className="reveal">Tot site-ul tău, pe un singur panou.</h2>
          <p className="sec-sub reveal">
            Fiecare obligație, colorată în funcție de status, filtrabilă după
            zonă, responsabil sau tip. Asta deschide un manager SSM luni
            dimineața, în loc de un fișier Excel în care nimeni nu mai are
            încredere.
          </p>

          <div className="appwin reveal">
            <div className="appbar">
              <span className="dots">
                <i></i>
                <i></i>
                <i></i>
              </span>
              <span className="url">app.getexpirationdate.com/site-a</span>
              <span className="who">Manager SSM · Locația A</span>
            </div>
            <div className="appbody">
              <div className="stats">
                <div className="stat v">
                  <div className="num">38</div>
                  <div className="lab">Valabile — cu timp suficient înainte</div>
                </div>
                <div className="stat s">
                  <div className="num">6</div>
                  <div className="lab">Expiră în următoarele 60 de zile</div>
                </div>
                <div className="stat o">
                  <div className="num">2</div>
                  <div className="lab">Restante — acționează acum</div>
                </div>
              </div>
              <div className="tabrow">
                <span className="tab on">Toate</span>
                <span className="tab">Instruiri</span>
                <span className="tab">Echipamente</span>
                <span className="tab">EIP</span>
                <span className="tab">Chimicale</span>
                <span className="tab">Autorizații</span>
              </div>
              <div className="trow head">
                <span>Obligație</span>
                <span className="cell">Zonă</span>
                <span className="cell">Valabil până la</span>
                <span>Status</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Autorizație lucru la înălțime</span>
                  <br />
                  <span className="on-sub">Echipa B · autorizație</span>
                </span>
                <span className="cell">Mentenanță</span>
                <span className="cell dt">2026-07-10</span>
                <span className="pill p-over">RESTANT</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Stingătoare de incendiu — verificare</span>
                  <br />
                  <span className="on-sub">Hala 2 · PSI</span>
                </span>
                <span className="cell">Administrativ</span>
                <span className="cell dt">2026-08-30</span>
                <span className="pill p-soon">33 ZILE</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Hamuri anticădere ×12</span>
                  <br />
                  <span className="on-sub">durată de viață EIP</span>
                </span>
                <span className="cell">Mentenanță</span>
                <span className="cell dt">2026-09-15</span>
                <span className="pill p-soon">49 ZILE</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Operator stivuitor — reevaluare</span>
                  <br />
                  <span className="on-sub">V. Pop · instruire</span>
                </span>
                <span className="cell">Logistică</span>
                <span className="cell dt">2027-04-18</span>
                <span className="pill p-ok">VALABIL</span>
              </div>
              <div className="trow">
                <span>
                  <span className="on-nm">Revizuire FDS — depozit solvenți</span>
                  <br />
                  <span className="on-sub">securitate chimică</span>
                </span>
                <span className="cell">SSM</span>
                <span className="cell dt">2027-01-15</span>
                <span className="pill p-ok">VALABIL</span>
              </div>
            </div>
          </div>

          <div className="caps">
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Panou radar în timp real
              </div>
              <p>
                Fiecare obligație pe un singur panou, colorată după status:
                valabilă, în curs de expirare sau restantă. Filtrare după
                zonă, responsabil sau tip.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Alerte progresive
              </div>
              <p>
                Notificări cu 60, 30 și 7 zile înainte, trimise responsabilului
                — și escaladate dacă o reînnoire depășește termenul.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Export de audit dintr-un clic
              </div>
              <p>
                Un registru PDF cu marcaj temporal, cu certificatul din
                spatele fiecărui element, gata pentru orice control.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Import din Excel
              </div>
              <p>
                Încarci lista pe care o ții deja. GED o citește și îți
                construiește registrul live în câteva minute.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Vizibilitate pe mai multe locații
              </div>
              <p>
                Administrezi mai multe locații, fiecare cu panoul și
                responsabilii ei, dintr-un singur cont.
              </p>
            </div>
            <div className="cap reveal">
              <div className="ch">
                <i className="k"></i>Roluri &amp; istoric de audit
              </div>
              <p>
                Acces de tip administrator, manager sau vizualizator, cu
                fiecare modificare a unei date înregistrată și marcată
                temporal.
              </p>
            </div>
          </div>

          <div style={{ marginTop: 28 }}>
            <Link href="/dashboard" className="btn">
              Deschide dashboard-ul demo live →
            </Link>
          </div>
        </div>
      </section>

      <section className="pad" id="expires">
        <div className="wrap">
          <div className="sec-eyebrow reveal">Un singur registru, tot domeniul</div>
          <h2 className="reveal">
            În domeniul SSM, totul expiră. GED le urmărește pe toate.
          </h2>
          <p className="sec-sub reveal">
            Instruiri, echipamente, substanțe chimice, autorizații — fiecare
            este doar o obligație cu o dată de valabilitate, un responsabil și
            un certificat. Un singur model acoperă toate tipurile, așa că
            nimic nu mai cade între sisteme diferite.
          </p>
          <div className="expires">
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Instruire SSM și PSI</span>
              <span className="er">SSM · PSI</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Durată de viață EIP</span>
              <span className="er">hamuri · măști de protecție</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Echipamente și ISCIR</span>
              <span className="er">ridicare · presiune</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Lucru la înălțime și spații închise</span>
              <span className="er">autorizații echipă</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Fișe de securitate chimică</span>
              <span className="er">revizuire FDS</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Verificări electrice</span>
              <span className="er">PRAM</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Audituri ISO 45001</span>
              <span className="er">ciclu de supraveghere</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Asigurări și răspundere civilă</span>
              <span className="er">reînnoiri certificate</span>
            </div>
            <div className="ex reveal">
              <i className="ed"></i>
              <span className="en">Autorizații și avize</span>
              <span className="er">reînnoiri</span>
            </div>
          </div>
        </div>
      </section>

      <section className="pad" id="how" style={{ background: "var(--paper-2)" }}>
        <div className="wrap">
          <div className="sec-eyebrow reveal">Cum funcționează</div>
          <h2 className="reveal">
            De la un Excel care te ține treaz noaptea, la un panou calm — într-o
            singură după-amiază.
          </h2>
          <div className="steps">
            <div className="step reveal">
              <div className="n">PASUL 01</div>
              <h3>Importă-ți lista</h3>
              <p>
                Încarci fișierul Excel pe care îl ții deja sau adaugi
                elementele manual. GED îl citește și construiește un registru
                live pentru fiecare obligație.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">PASUL 02</div>
              <h3>Vezi fiecare status</h3>
              <p>
                Fiecare obligație primește o culoare — valabilă, expiră curând
                sau restantă — pe un singur panou pentru tot site-ul,
                filtrabil după zonă sau responsabil.
              </p>
            </div>
            <div className="step reveal">
              <div className="n">PASUL 03</div>
              <h3>Fii alertat la timp</h3>
              <p>
                Notificările ajung la persoana potrivită cu 60, 30 și 7 zile
                înainte și escaladează dacă o reînnoire depășește termenul.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="pad audit" id="audit">
        <div className="wrap audit-grid">
          <div>
            <div className="sec-eyebrow reveal">Când vine inspectorul</div>
            <h2 className="reveal">
              Predai un registru curat — în loc să te panichezi.
            </h2>
            <p className="sec-sub reveal">
              Fiecare obligație are certificatul, datele și un istoric marcat
              temporal al cine a reînnoit ce. Exporți tot registrul ca PDF în
              clipa în care ITM sau o echipă de audit îl cere. Dovada e deja
              pregătită.
            </p>
          </div>
          <div className="doc reveal">
            <div className="doc-h">
              <span className="dt">Registru de conformitate — Locația A</span>
              <span className="dm">
                EXPORTAT 2026-07-28
                <br />
                GED · Verumsell SRL
              </span>
            </div>
            <div className="doc-row">
              <span className="dn">Autorizație lucru la înălțime — Echipa B</span>
              <span className="dd">2026-11-01</span>
              <span className="pill p-ok">VALABIL</span>
            </div>
            <div className="doc-row">
              <span className="dn">Reevaluare operator stivuitor — V. Pop</span>
              <span className="dd">2027-04-18</span>
              <span className="pill p-ok">VALABIL</span>
            </div>
            <div className="doc-row">
              <span className="dn">Stingătoare de incendiu — Hala 2</span>
              <span className="dd">2026-08-30</span>
              <span className="pill p-soon">30 ZILE</span>
            </div>
            <div className="doc-row">
              <span className="dn">Pod rulant — ISCIR</span>
              <span className="dd">2026-11-02</span>
              <span className="pill p-ok">VALABIL</span>
            </div>
            <div className="doc-row">
              <span className="dn">Revizuire FDS — depozit solvenți</span>
              <span className="dd">2027-01-15</span>
              <span className="pill p-ok">VALABIL</span>
            </div>
          </div>
        </div>
      </section>

      <section className="pad" id="security">
        <div className="wrap">
          <div className="sec-eyebrow reveal">Construit pentru încredere</div>
          <h2 className="reveal">Datele de conformitate merită o gestionare conformă.</h2>
          <p className="sec-sub reveal">
            GED păstrează datele obligațiilor și certificatele lor, plus doar
            datele personale strict necesare pentru o notificare. Minimizarea
            datelor este parte din design, nu un gând ulterior.
          </p>
          <div className="sec-grid">
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>GDPR by design
              </div>
              <p>
                Stocăm ce este o obligație și când expiră — nu detaliile
                sensibile din spatele ei. Export și drept la ștergere incluse
                din start.
              </p>
            </div>
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>Găzduire în UE
              </div>
              <p>Datele tale rămân găzduite în UE. Niciun transfer către terți, niciodată.</p>
            </div>
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>Acces bazat pe roluri
              </div>
              <p>
                Administratorii, managerii și vizualizatorii văd exact ce
                trebuie — nimic în plus.
              </p>
            </div>
            <div className="sc reveal">
              <div className="sh">
                <i className="k"></i>Istoric complet de audit
              </div>
              <p>Fiecare modificare a unei date sau a unei înregistrări este înregistrată, marcată temporal și demonstrabilă.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="final">
        <div className="wrap">
          <h2>Nu mai afla vestea proastă chiar la control.</h2>
          <p>
            Configurezi tot site-ul într-o după-amiază și lași GED să
            urmărească datele. Accesul anticipat este deschis acum.
          </p>
          <div className="cta">
            <input
              id="email-bottom"
              type="email"
              placeholder="tu@companie.ro"
              aria-label="Email de serviciu"
            />
            <button className="btn">Solicită acces anticipat</button>
          </div>
          <div className="reassure">
            <span>
              <i className="dot"></i>RO · DE · EN
            </span>
            <span>
              <i className="dot"></i>Îți imporți lista existentă
            </span>
            <span>
              <i className="dot"></i>Fără card bancar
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
                Get Expiration Date. Obligațiile de sănătate și securitate în
                muncă pe care nu-ți poți permite să le uiți — urmărite, la
                timp.
              </p>
              <div className="foot-made">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/verumsell-logo.png" alt="Verumsell SRL" />
                <span>Un produs Verumsell SRL</span>
              </div>
            </div>
            <div className="foot-cols">
              <div className="foot-col">
                <b>Produs</b>
                <a href="#platform">Platformă</a>
                <a href="#expires">Ce expiră</a>
                <a href="#how">Cum funcționează</a>
                <a href="#security">Securitate</a>
              </div>
              <div className="foot-col">
                <b>Companie</b>
                <a href="#">Verumsell SRL</a>
                <a href="#">Contact</a>
                <a href="#">Confidențialitate</a>
              </div>
            </div>
          </div>
          <div className="foot-bottom">
            <span>© 2026 Verumsell SRL · Timișoara, România</span>
            <span className="mono">getexpirationdate.com</span>
          </div>
        </div>
      </footer>
    </>
  );
}
