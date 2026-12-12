// The free obligations check: what it says, per language. Like the landing
// page, each language is written for what people there search for:
// RO "ce obligații SSM are firma", "obligații SSM angajator";
// DE "Pflichten Arbeitgeber Arbeitsschutz", "Prüfpflichten";
// EN "workplace safety obligations checklist".
// The obligations themselves come from lib/catalogue — never from this file.

import type { LandingLocale } from "./copy";

export const HEADCOUNT_BANDS = [
  { value: 5, key: "1-9" },
  { value: 15, key: "10-19" },
  { value: 30, key: "20-49" },
  { value: 100, key: "50-249" },
  { value: 300, key: "250+" },
] as const;

export interface CheckCopy {
  meta: { title: string; description: string };
  breadcrumb: string;
  hero: { eyebrow: string; h1: string; lede: string; facts: [string, string, string] };
  wizard: {
    progress: string; // {n} {total}
    back: string;
    next: string;
    finish: string;
    soFar: string;
    count: { one: string; few: string; other: string };
    yes: string;
    no: string;
    pickAll: string;
    country: { q: string; help: string };
    industry: { q: string };
    headcount: { q: string; bands: Record<(typeof HEADCOUNT_BANDS)[number]["key"], string> };
    electrical: { q: string; help: string };
    lifting: { q: string; help: string };
    liftingTypes: { q: string };
    pressure: { q: string; help: string };
    chemicals: { q: string; help: string };
    height: { q: string; help: string };
    notCovered: string;
    notCoveredCta: string;
  };
  results: {
    title: { one: string; few: string; other: string };
    sub: string; // {country}
    legal: string;
    cycle: string;
    pdf: string;
    build: string;
    edit: string;
    restart: string;
    disclaimer: string;
    printTitle: string; // {country}
    printGenerated: string; // {date}
    answers: string;
    mailSubject: string;
    mailBody: string; // {count} {country} {industry} {headcount}
  };
  universal: { h2: string; sub: string; legal: string; cycle: string };
  how: { h2: string; points: { t: string; d: string }[] };
  faq: { h2: string; items: { q: string; a: string }[] };
  cta: { h2: string; lede: string };
}

const en: CheckCopy = {
  meta: {
    title: "Workplace Safety Obligations Checklist — Free Check | GED",
    description:
      "Find out which occupational safety and health obligations apply to your company in Romania or Germany — training, equipment inspections, fire safety, chemicals — with the legal basis and renewal cycle. Free, no account.",
  },
  breadcrumb: "Free obligations check",
  hero: {
    eyebrow: "Free tool · no account · nothing stored",
    h1: "Which safety obligations apply to your company?",
    lede: "Answer up to nine quick questions about your workplace. You get the list of occupational safety and health obligations that apply to you — each with its legal basis and how often it has to be renewed.",
    facts: ["Romania & Germany", "Legal basis on every line", "Save it as a PDF"],
  },
  wizard: {
    progress: "Question {n} of {total}",
    back: "Back",
    next: "Next",
    finish: "Show my obligations",
    soFar: "So far:",
    count: { one: "{count} obligation", few: "{count} obligations", other: "{count} obligations" },
    yes: "Yes",
    no: "No",
    pickAll: "Pick all that apply",
    country: { q: "Where is your workplace?", help: "Obligations follow the law of the country the people work in." },
    industry: { q: "What does your company do?" },
    headcount: { q: "How many people work there?", bands: { "1-9": "1–9", "10-19": "10–19", "20-49": "20–49", "50-249": "50–249", "250+": "250 or more" } },
    electrical: { q: "Do you run your own electrical installations or machines?", help: "Distribution boards, production machines, workshop tools." },
    lifting: { q: "Is there lifting equipment on site?", help: "Cranes, hoists, forklifts, lifts, work platforms." },
    liftingTypes: { q: "Which kinds of lifting equipment?" },
    pressure: { q: "Are there pressure vessels?", help: "Compressed-air receivers, boilers, autoclaves, gas installations." },
    chemicals: { q: "Do you store or use hazardous chemicals?", help: "Anything that comes with a safety data sheet: solvents, paints, oils, acids, gases." },
    height: { q: "Does anyone work at height?", help: "Ladders, scaffolding, roofs, high racking — anywhere a fall is possible." },
    notCovered: "Austria and Switzerland are coming soon — their rules differ enough that we won't guess. Leave your email and we'll tell you when they're ready.",
    notCoveredCta: "Tell me when it's ready",
  },
  results: {
    title: { one: "{count} obligation applies to your company", few: "{count} obligations apply to your company", other: "{count} obligations apply to your company" },
    sub: "Based on your answers and the {country} catalogue GED maintains by hand. Every line traces back to a real legal reference.",
    legal: "Legal basis",
    cycle: "Renewal",
    pdf: "Save as PDF",
    build: "Build this register in GED",
    edit: "Change my answers",
    restart: "Start over",
    disclaimer:
      "This list is guidance: the obligations that most commonly apply to the answers you gave. It isn't legal advice and may not be complete for your specific activity — confirm it with your occupational safety service.",
    printTitle: "Safety & health obligations — {country}",
    printGenerated: "Generated on {date} with the free check at getexpirationdate.com",
    answers: "Your answers",
    mailSubject: "My safety obligations — GED",
    mailBody: "Hello, I ran the free obligations check: {count} obligations ({country}, {industry}, {headcount} people). I'd like to track them in GED. My work email: ",
  },
  universal: { h2: "Obligations every employer has", sub: "These apply from the first employee, whatever your industry.", legal: "Legal basis", cycle: "Renewal" },
  how: {
    h2: "How the check works",
    points: [
      { t: "No guessing", d: "Every obligation comes from a catalogue of legal requirements that we maintain by hand, with the article it rests on. Nothing is generated." },
      { t: "Your answers switch rules on", d: "Lifting equipment adds its periodic inspections, chemicals add safety data sheet reviews, 50 people or more adds fire hydrant checks and an evacuation plan review — and so on." },
      { t: "Nothing leaves your browser", d: "The check runs on your device and stores nothing. You decide whether to save the PDF or turn the list into a live register." },
    ],
  },
  faq: {
    h2: "Questions about safety obligations",
    items: [
      { q: "Which safety obligations does every employer have?", a: "In both Romania and Germany: safety training when people start and at regular intervals afterwards, a risk assessment for every workplace, fire-safety measures and extinguisher checks, first aid, and occupational medical check-ups scheduled for every employee. Equipment, chemicals and work at height add their own inspections." },
      { q: "How often must safety training be repeated?", a: "In Romania, periodic training is due at least every 6 months, and every 12 months for office staff (HG 1425/2006). In Germany, the Unterweisung is repeated at least once a year (ArbSchG §12, DGUV Vorschrift 1 §4)." },
      { q: "Is this list legal advice?", a: "No. It's the obligations that most commonly apply to the answers you gave, with their legal basis. Your occupational safety service should confirm it for your specific activity." },
      { q: "Can GED remind me before these obligations expire?", a: "Yes — that's what GED is for. It turns this list into a live register, warns the person responsible 60, 30 and 7 days ahead, and has an inspection pack ready in one click." },
    ],
  },
  cta: { h2: "Turn the list into a live register.", lede: "GED imports these obligations, watches every date and warns the right person before anything lapses." },
};

const ro: CheckCopy = {
  meta: {
    title: "Ce obligații SSM are firma mea? Verificare gratuită | GED",
    description:
      "Află gratuit ce obligații SSM și PSI are firma ta: instruiri, verificări ISCIR, stingătoare, PRAM, substanțe chimice, lucru la înălțime — cu temeiul legal și periodicitatea fiecăreia. Fără cont.",
  },
  breadcrumb: "Verificare obligații SSM",
  hero: {
    eyebrow: "Gratuit · fără cont · nu salvăm nimic",
    h1: "Ce obligații SSM are firma ta?",
    lede: "Răspunzi la cel mult nouă întrebări scurte despre locul de muncă. Primești lista obligațiilor de securitate și sănătate în muncă și PSI care ți se aplică — fiecare cu temeiul legal și cât de des trebuie reînnoită.",
    facts: ["România și Germania", "Temei legal pe fiecare rând", "Salvezi lista în PDF"],
  },
  wizard: {
    progress: "Întrebarea {n} din {total}",
    back: "Înapoi",
    next: "Mai departe",
    finish: "Arată-mi obligațiile",
    soFar: "Până acum:",
    count: { one: "{count} obligație", few: "{count} obligații", other: "{count} de obligații" },
    yes: "Da",
    no: "Nu",
    pickAll: "Alege tot ce se aplică",
    country: { q: "Unde se află locul de muncă?", help: "Obligațiile urmează legea țării în care lucrează oamenii." },
    industry: { q: "Cu ce se ocupă firma?" },
    headcount: { q: "Câți oameni lucrează acolo?", bands: { "1-9": "1–9", "10-19": "10–19", "20-49": "20–49", "50-249": "50–249", "250+": "250 sau mai mulți" } },
    electrical: { q: "Ai instalații electrice sau utilaje proprii?", help: "Tablouri electrice, utilaje de producție, scule de atelier." },
    lifting: { q: "Ai echipamente de ridicat?", help: "Poduri rulante, macarale, palane, stivuitoare, ascensoare, platforme." },
    liftingTypes: { q: "Ce echipamente de ridicat ai?" },
    pressure: { q: "Ai recipiente sub presiune?", help: "Recipiente de aer comprimat, cazane, autoclave, instalații de gaze." },
    chemicals: { q: "Depozitezi sau folosești substanțe chimice periculoase?", help: "Orice vine cu fișă cu date de securitate: solvenți, vopsele, uleiuri, acizi, gaze." },
    height: { q: "Se lucrează la înălțime?", help: "Scări, schele, acoperișuri, rafturi înalte — oriunde e posibilă o cădere." },
    notCovered: "Austria și Elveția vin în curând — regulile diferă destul încât să nu ghicim. Lasă-ne emailul și îți spunem când sunt gata.",
    notCoveredCta: "Anunță-mă când e gata",
  },
  results: {
    title: { one: "Firma ta are {count} obligație", few: "Firma ta are {count} obligații", other: "Firma ta are {count} de obligații" },
    sub: "Pe baza răspunsurilor tale și a catalogului pentru {country} pe care GED îl întreține manual. Fiecare rând trimite la o prevedere legală reală.",
    legal: "Temei legal",
    cycle: "Periodicitate",
    pdf: "Salvează în PDF",
    build: "Construiește registrul în GED",
    edit: "Schimbă răspunsurile",
    restart: "Ia-o de la capăt",
    disclaimer:
      "Lista are caracter orientativ: obligațiile care se aplică cel mai des pentru răspunsurile date. Nu este consultanță juridică și poate să nu fie completă pentru activitatea ta — confirm-o cu serviciul tău SSM.",
    printTitle: "Obligații SSM și PSI — {country}",
    printGenerated: "Generat la {date} cu verificarea gratuită de pe getexpirationdate.com",
    answers: "Răspunsurile tale",
    mailSubject: "Obligațiile SSM ale firmei mele — GED",
    mailBody: "Bună ziua, am făcut verificarea gratuită: {count} obligații ({country}, {industry}, {headcount} angajați). Aș vrea să le urmăresc în GED. Emailul meu de serviciu: ",
  },
  universal: { h2: "Obligații SSM pentru orice angajator", sub: "Se aplică de la primul angajat, indiferent de domeniu.", legal: "Temei legal", cycle: "Periodicitate" },
  how: {
    h2: "Cum funcționează verificarea",
    points: [
      { t: "Nu ghicim", d: "Fiecare obligație vine dintr-un catalog de cerințe legale întreținut manual, cu articolul pe care se bazează. Nimic nu e generat." },
      { t: "Răspunsurile tale activează reguli", d: "Echipamentele de ridicat aduc verificările ISCIR, substanțele chimice aduc revizuirea fișelor cu date de securitate, de la 50 de angajați apar verificarea hidranților și revalidarea autorizației de securitate la incendiu — și așa mai departe." },
      { t: "Nimic nu pleacă din browser", d: "Verificarea rulează pe dispozitivul tău și nu salvează nimic. Tu decizi dacă salvezi PDF-ul sau transformi lista într-un registru viu." },
    ],
  },
  faq: {
    h2: "Întrebări despre obligațiile SSM",
    items: [
      { q: "Ce obligații SSM are orice angajator?", a: "Instruirea SSM la angajare și periodic, evaluarea riscurilor pentru fiecare loc de muncă, măsuri PSI și verificarea stingătoarelor, prim ajutor și programarea controlului medical de medicina muncii pentru fiecare angajat. Echipamentele, substanțele chimice și lucrul la înălțime vin cu verificări proprii." },
      { q: "Cât de des se face instruirea periodică SSM?", a: "Conform HG 1425/2006, instruirea periodică se face cel puțin o dată la 6 luni, iar pentru personalul tehnico-administrativ cel puțin o dată la 12 luni." },
      { q: "Lista este consultanță juridică?", a: "Nu. Sunt obligațiile care se aplică cel mai des pentru răspunsurile date, cu temeiul lor legal. Serviciul tău SSM trebuie să o confirme pentru activitatea concretă." },
      { q: "Mă poate anunța GED înainte să expire aceste obligații?", a: "Da — pentru asta există GED. Transformă lista într-un registru viu, îl anunță pe responsabil cu 60, 30 și 7 zile înainte și pregătește dosarul pentru control ITM dintr-un clic." },
    ],
  },
  cta: { h2: "Transformă lista într-un registru viu.", lede: "GED importă aceste obligații, urmărește fiecare termen și anunță omul potrivit înainte să expire ceva." },
};

const de: CheckCopy = {
  meta: {
    title: "Welche Pflichten hat der Arbeitgeber im Arbeitsschutz? Gratis-Check | GED",
    description:
      "Kostenlos prüfen, welche Pflichten im Arbeitsschutz für Ihren Betrieb gelten: Unterweisungen, Prüfungen nach BetrSichV und DGUV, Brandschutz, Gefahrstoffe — mit Rechtsgrundlage und Prüfintervall. Ohne Konto.",
  },
  breadcrumb: "Pflichten-Check Arbeitsschutz",
  hero: {
    eyebrow: "Kostenlos · ohne Konto · nichts wird gespeichert",
    h1: "Welche Pflichten im Arbeitsschutz gelten für Ihren Betrieb?",
    lede: "Beantworten Sie bis zu neun kurze Fragen zu Ihrem Betrieb. Sie erhalten die Liste der Pflichten im Arbeits- und Gesundheitsschutz, die für Sie gelten — jeweils mit Rechtsgrundlage und Prüfintervall.",
    facts: ["Deutschland & Rumänien", "Rechtsgrundlage in jeder Zeile", "Als PDF speichern"],
  },
  wizard: {
    progress: "Frage {n} von {total}",
    back: "Zurück",
    next: "Weiter",
    finish: "Meine Pflichten anzeigen",
    soFar: "Bisher:",
    count: { one: "{count} Pflicht", few: "{count} Pflichten", other: "{count} Pflichten" },
    yes: "Ja",
    no: "Nein",
    pickAll: "Alles Zutreffende auswählen",
    country: { q: "Wo liegt Ihr Betrieb?", help: "Die Pflichten folgen dem Recht des Landes, in dem gearbeitet wird." },
    industry: { q: "Was macht Ihr Unternehmen?" },
    headcount: { q: "Wie viele Personen arbeiten dort?", bands: { "1-9": "1–9", "10-19": "10–19", "20-49": "20–49", "50-249": "50–249", "250+": "250 oder mehr" } },
    electrical: { q: "Betreiben Sie eigene elektrische Anlagen oder Maschinen?", help: "Verteilungen, Produktionsmaschinen, Werkstattgeräte." },
    lifting: { q: "Gibt es Hebezeuge oder Flurförderzeuge?", help: "Krane, Hebezeuge, Gabelstapler, Aufzüge, Hubarbeitsbühnen." },
    liftingTypes: { q: "Welche Geräte?" },
    pressure: { q: "Gibt es Druckbehälter?", help: "Druckluftbehälter, Kessel, Autoklaven, Gasanlagen." },
    chemicals: { q: "Lagern oder verwenden Sie Gefahrstoffe?", help: "Alles mit Sicherheitsdatenblatt: Lösemittel, Lacke, Öle, Säuren, Gase." },
    height: { q: "Wird in der Höhe gearbeitet?", help: "Leitern, Gerüste, Dächer, hohe Regale — überall, wo Absturz möglich ist." },
    notCovered: "Österreich und die Schweiz folgen in Kürze — die Regeln unterscheiden sich so, dass wir nicht raten. Hinterlassen Sie Ihre E-Mail, wir melden uns, sobald es so weit ist.",
    notCoveredCta: "Benachrichtigen Sie mich",
  },
  results: {
    title: { one: "{count} Pflicht gilt für Ihren Betrieb", few: "{count} Pflichten gelten für Ihren Betrieb", other: "{count} Pflichten gelten für Ihren Betrieb" },
    sub: "Auf Grundlage Ihrer Antworten und des Katalogs für {country}, den GED von Hand pflegt. Jede Zeile führt auf eine echte Rechtsgrundlage zurück.",
    legal: "Rechtsgrundlage",
    cycle: "Intervall",
    pdf: "Als PDF speichern",
    build: "Dieses Register in GED anlegen",
    edit: "Antworten ändern",
    restart: "Neu beginnen",
    disclaimer:
      "Die Liste ist eine Orientierung: die Pflichten, die bei Ihren Antworten am häufigsten gelten. Sie ist keine Rechtsberatung und für Ihre konkrete Tätigkeit möglicherweise nicht vollständig — bitte mit Ihrer Fachkraft für Arbeitssicherheit abstimmen.",
    printTitle: "Pflichten im Arbeitsschutz — {country}",
    printGenerated: "Erstellt am {date} mit dem kostenlosen Check auf getexpirationdate.com",
    answers: "Ihre Antworten",
    mailSubject: "Unsere Pflichten im Arbeitsschutz — GED",
    mailBody: "Guten Tag, ich habe den kostenlosen Pflichten-Check gemacht: {count} Pflichten ({country}, {industry}, {headcount} Beschäftigte). Ich möchte sie mit GED verwalten. Meine geschäftliche E-Mail: ",
  },
  universal: { h2: "Pflichten, die jeder Arbeitgeber hat", sub: "Sie gelten ab dem ersten Beschäftigten, unabhängig von der Branche.", legal: "Rechtsgrundlage", cycle: "Intervall" },
  how: {
    h2: "So funktioniert der Check",
    points: [
      { t: "Kein Raten", d: "Jede Pflicht stammt aus einem von Hand gepflegten Katalog rechtlicher Anforderungen, mit dem Paragrafen, auf dem sie beruht. Nichts wird generiert." },
      { t: "Ihre Antworten schalten Regeln frei", d: "Hebezeuge bringen ihre wiederkehrenden Prüfungen mit, Gefahrstoffe die Prüfung der Sicherheitsdatenblätter, ab 50 Beschäftigten kommen Wandhydranten und der Flucht- und Rettungsplan dazu — und so weiter." },
      { t: "Nichts verlässt Ihren Browser", d: "Der Check läuft auf Ihrem Gerät und speichert nichts. Sie entscheiden, ob Sie das PDF speichern oder daraus ein lebendes Register machen." },
    ],
  },
  faq: {
    h2: "Fragen zu Pflichten im Arbeitsschutz",
    items: [
      { q: "Welche Pflichten hat jeder Arbeitgeber im Arbeitsschutz?", a: "Unterweisung bei Einstellung und danach regelmäßig, eine Gefährdungsbeurteilung für jeden Arbeitsplatz, Brandschutz und Prüfung der Feuerlöscher, Erste Hilfe und die arbeitsmedizinische Vorsorge für die Beschäftigten. Geräte, Gefahrstoffe und Arbeiten in der Höhe bringen eigene Prüfungen mit." },
      { q: "Wie oft muss die Unterweisung wiederholt werden?", a: "Mindestens einmal jährlich (ArbSchG §12, DGUV Vorschrift 1 §4), bei Jugendlichen halbjährlich, und zusätzlich bei neuen Tätigkeiten, Arbeitsmitteln oder Gefährdungen." },
      { q: "Ist die Liste eine Rechtsberatung?", a: "Nein. Es sind die Pflichten, die bei Ihren Antworten am häufigsten gelten, mit ihrer Rechtsgrundlage. Ihre Fachkraft für Arbeitssicherheit sollte sie für Ihre konkrete Tätigkeit bestätigen." },
      { q: "Kann GED mich erinnern, bevor diese Pflichten ablaufen?", a: "Ja — genau dafür gibt es GED. Es macht aus dieser Liste ein lebendes Register, erinnert die verantwortliche Person 60, 30 und 7 Tage vorher und erstellt das Prüfungspaket mit einem Klick." },
    ],
  },
  cta: { h2: "Machen Sie aus der Liste ein lebendes Register.", lede: "GED übernimmt diese Pflichten, überwacht jede Frist und erinnert die richtige Person, bevor etwas abläuft." },
};

export const CHECK_COPY: Record<LandingLocale, CheckCopy> = { en, ro, de };

/** Picks one/few/other by the language's plural rules (Romanian "few": 0 and 2–19). */
export function pluralOf(locale: LandingLocale, n: number, forms: { one: string; few: string; other: string }): string {
  const cat = new Intl.PluralRules(locale).select(n);
  const form = cat === "one" ? forms.one : cat === "few" ? forms.few : forms.other;
  return form.replace("{count}", String(n));
}
