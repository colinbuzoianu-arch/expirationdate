// Everything the landing page says, per language. Written for people, then
// checked against what they search for: each language carries its own
// keywords (RO: "evidență SSM", "termene ISCIR", "verificare stingătoare";
// DE: "Prüffristen", "Unterweisung", "DGUV"), not a translation of English.
// The numbers inside the mock-ups are sample screen data, never claims.

export type LandingLocale = "en" | "ro" | "de";

export interface LandingCopy {
  locale: LandingLocale;
  path: string;
  checkPath: string;
  meta: { title: string; description: string; ogAlt: string };
  nav: { features: string; how: string; inspection: string; check: string; faq: string; login: string; demo: string; menu: string; home: string };
  hero: {
    eyebrow: string;
    h1a: string;
    h1b: string;
    lede: string;
    ledeShort: string;
    ctaDemo: string;
    ctaCheck: string;
    proof: [string, string, string];
  };
  board: {
    title: string;
    green: string;
    rows: { name: string; sub: string; date: string; note: string }[];
    flip: { name: string; sub: string; before: string; beforeNote: string; after: string; afterNote: string };
    weeks: string;
    teams: { from: string; title: string; line: string };
    tag: { name: string; place: string; scan: string };
    pack: string;
  };
  laws: string;
  marquee: string[];
  how: { eyebrow: string; h2: string; steps: { t: string; d: string }[] };
  features: {
    eyebrow: string;
    h2: string;
    sub: string;
    today: { t: string; d: string; valid: string; expiring: string; overdue: string };
    alerts: { t: string; d: string; chips: string[] };
    scan: { t: string; d: string; file: string; date: string };
    qr: { t: string; d: string };
    docs: { t: string; d: string };
    team: { t: string; d: string };
  };
  inspection: {
    eyebrow: string;
    h2: string;
    lede: string;
    points: string[];
    ready: string;
    valid: string;
    expiring: string;
    overdue: string;
    noProof: string;
    download: string;
    tree: string[];
  };
  qr: {
    eyebrow: string;
    h2: string;
    lede: string;
    facts: string[];
    tagName: string;
    tagPlace: string;
    scan: string;
    status: string;
    validUntil: string;
    daysLeft: string;
    company: string;
    live: string;
  };
  check: {
    eyebrow: string;
    h2: string;
    lede: string;
    cta: string;
    progress: string;
    question: string;
    options: [string, string, string, string, string, string];
    soFar: string;
    count: string;
    next: string;
  };
  security: { eyebrow: string; h2: string; lede: string; items: { t: string; d: string }[] };
  faq: { eyebrow: string; h2: string; items: { q: string; a: string }[] };
  cta: { h2: string; lede: string; emailLabel: string; placeholder: string; button: string; alt: string; mailSubject: string; mailBody: string };
  footer: { tagline: string; product: string; languages: string; company: string; address: string; rights: string };
  soon: { title: string; h1: string; lede: string; back: string };
}

const en: LandingCopy = {
  locale: "en",
  path: "/",
  checkPath: "/safety-obligations-check",
  meta: {
    title: "Safety Compliance Tracking Software for Expiry Dates | GED",
    description:
      "Track every safety training, equipment inspection, permit and certificate in one register. Alerts 60, 30 and 7 days ahead by email, Teams or Slack — and a one-click inspection pack.",
    ogAlt: "GED — keep every safety obligation in the green",
  },
  nav: { features: "Features", how: "How it works", inspection: "Inspection pack", check: "Free obligations check", faq: "FAQ", login: "Log in", demo: "Book a demo", menu: "Menu", home: "GED — Get Expiration Date, home" },
  hero: {
    eyebrow: "Safety & health compliance software",
    h1a: "Keep every safety obligation",
    h1b: "in the green.",
    lede: "GED tracks every training, inspection, permit and certificate your workplace must keep valid. It warns the right person 60, 30 and 7 days ahead — by email, Teams or Slack — and has your inspection file ready in one click.",
    ledeShort: "Every training, inspection and permit — warned 60, 30 and 7 days ahead by email, Teams or Slack.",
    ctaDemo: "Book a demo",
    ctaCheck: "Which obligations apply to me?",
    proof: ["Română · Deutsch · English", "Hosted in the EU", "GDPR export & erasure built in"],
  },
  board: {
    title: "Compliance radar · Hall 1",
    green: "94% in the green",
    rows: [
      { name: "Forklift operator authorisation", sub: "V. Pop · authorisation", date: "18 Apr 2027", note: "valid until" },
      { name: "Fire extinguishers — inspection", sub: "Hall 2 · fire safety", date: "30 Jan 2027", note: "in 33 days" },
    ],
    flip: { name: "Overhead crane — lifting inspection", sub: "Bay 4 · lifting equipment", before: "2 Dec 2026", beforeNote: "overdue", after: "2 Dec 2027", afterNote: "renewed ✓" },
    weeks: "12 weeks",
    teams: { from: "GED · #safety-team · Teams", title: "3 obligations need attention", line: "Overdue: crane inspection" },
    tag: { name: "Fire extinguisher P6", place: "Hall 1", scan: "Scan for status →" },
    pack: "Inspection pack ready · 1 ZIP",
  },
  laws: "Built on the rules you're inspected against",
  marquee: [
    "Periodic safety training",
    "Fire extinguisher checks",
    "Lifting equipment",
    "Earthing & electrical tests",
    "Safety data sheets",
    "Work-at-height permits",
    "Forklift authorisations",
    "PPE replacement",
    "ISO 45001 audits",
    "Liability insurance",
  ],
  how: {
    eyebrow: "How it works",
    h2: "From a spreadsheet nobody trusts to a live register — in one afternoon.",
    steps: [
      { t: "Answer a few questions", d: "What you make, how many people, which equipment and chemicals. GED builds your register — with the legal basis on every line." },
      { t: "Import what you have", d: "Upload your Excel or CSV register. Columns are matched for you, nothing is retyped, every date lands in the right place." },
      { t: "Scan the certificate", d: "Photograph a report or certificate with your phone. GED reads the new expiry date and files the evidence on the right obligation." },
      { t: "Get warned in time", d: "The owner hears 60, 30 and 7 days ahead. If something lapses, GED escalates — and tells your team channel." },
    ],
  },
  features: {
    eyebrow: "Features",
    h2: "One radar for everything that expires.",
    sub: "Training, equipment checks, permits, chemicals, insurance — one register, one traffic light, one place to prove it.",
    today: { t: "Today, at a glance", d: "What's overdue, what's next, what's yours. A compliance trend that shows management the work is paying off.", valid: "Valid", expiring: "Expiring", overdue: "Overdue" },
    alerts: { t: "Alerts where your team already is", d: "Email at 60, 30 and 7 days, a Monday digest per person, and one daily post in Microsoft Teams or Slack.", chips: ["Email", "Weekly digest", "Teams", "Slack", "Outlook calendar"] },
    scan: { t: "Scan instead of typing", d: "Point your phone at an inspection report. GED reads the expiry date, attaches the file and renews the obligation.", file: "Crane inspection report.pdf", date: "→ 2 Dec 2027" },
    qr: { t: "QR tags on every machine", d: "Print A4 sheets of stickers. Anyone who scans one sees on the spot whether the inspection is still valid — no app, no login." },
    docs: { t: "Paperwork drafted for you", d: "Appointment decisions, training records and renewal requests, filled in from the register and ready to sign." },
    team: { t: "Every obligation has an owner", d: "Invite your team as admin, manager or viewer. Bulk-assign, bulk-renew, and see exactly who changed what, and when." },
  },
  inspection: {
    eyebrow: "Inspection pack",
    h2: "The inspector is at the gate. Hand over one file.",
    lede: "One click builds a ZIP with everything a labour inspector, insurer or ISO auditor asks for — and GED tells you beforehand what to fix first.",
    points: [
      "A one-page summary of what's valid, expiring and missing",
      "The full register and the audit report with every change",
      "Every certificate, filed per obligation, with a tamper-evident fingerprint",
    ],
    ready: "How ready you are right now",
    valid: "Valid",
    expiring: "Expiring",
    overdue: "Overdue",
    noProof: "No proof",
    download: "Download the pack (ZIP)",
    tree: ["inspection-pack-2026-12-12.zip", "├─ 00-read-me.txt", "├─ 01-register.csv", "├─ 02-audit-report.pdf", "└─ 03-evidence/", "   ├─ 01 Crane inspection — Bay 4/", "   ├─ 02 Fire extinguishers — Hall 2/", "   └─ evidence-index.csv · SHA-256"],
  },
  qr: {
    eyebrow: "QR inspection tags",
    h2: "A sticker that never goes out of date.",
    lede: "Print the tags and stick them on extinguishers, cranes, pressure vessels and racks. A scan shows green, amber or red — read live from your register, in the scanner's language. Renew in GED and every sticker updates itself.",
    facts: ["A4 · 24 labels per sheet", "No app, no login", "Never shows personal data"],
    tagName: "Fire extinguisher P6",
    tagPlace: "Hall 1 · fire safety",
    scan: "Scan for status →",
    status: "Inspection valid",
    validUntil: "Valid until 30 Aug 2027",
    daysLeft: "261 days left",
    company: "Hall 1 · Metalica Vest SRL",
    live: "Read live from the GED register",
  },
  check: {
    eyebrow: "Free · no account needed",
    h2: "Which safety obligations apply to your company?",
    lede: "Answer a few questions about your site. Get the list of obligations you're subject to, with the legal basis and renewal cycle for each — as a PDF, or straight into GED.",
    cta: "Start the free check",
    progress: "Question 3 of 8",
    question: "Which equipment is on your site?",
    options: ["Forklifts", "Cranes & hoists", "Pressure vessels", "Welding stations", "Scaffolding", "None of these"],
    soFar: "So far:",
    count: "14 obligations",
    next: "Next",
  },
  security: {
    eyebrow: "Security & GDPR",
    h2: "Compliance data, handled compliantly.",
    lede: "GED keeps only what a reminder needs: a date, the proof, and an owner's name and email.",
    items: [
      { t: "Hosted in the EU", d: "Data and files stay in an EU region, kept separate for each company." },
      { t: "Every change on record", d: "An audit trail of who changed which date, and when." },
      { t: "GDPR export & erasure", d: "Find a person, export their data, or anonymise them — in two clicks." },
      { t: "No medical data, by design", d: "Medical documents are recognised and refused at upload." },
    ],
  },
  faq: {
    eyebrow: "FAQ",
    h2: "Questions safety managers ask us",
    items: [
      { q: "What is safety compliance tracking software?", a: "It replaces the spreadsheet of expiry dates. GED holds every obligation your workplace must keep valid — training, equipment inspections, permits, safety data sheets, insurance — and warns the person responsible before anything lapses." },
      { q: "Which obligations can GED track?", a: "Anything with a validity date: periodic and induction training, operator authorisations, PPE, lifting and pressure equipment, fire extinguishers, electrical and earthing tests, safety data sheets, work permits, ISO audits and insurance. Anything missing from the catalogue can be added as your own obligation." },
      { q: "Can I import my existing Excel register?", a: "Yes. Upload a CSV or Excel file: GED matches the columns and shows you a preview before anything is saved." },
      { q: "Does GED store medical fitness records?", a: "No. GED tracks dates and evidence, never health data. Medical documents are recognised and refused at upload — occupational medicine belongs in a dedicated medical system." },
      { q: "Does it work in Romanian and German?", a: "Yes. The app, the alerts and the generated documents are in Romanian, German and English, and each person works in their own language." },
      { q: "Where is my data stored?", a: "In the European Union. Each company's data is kept separate, and every change is recorded in an audit trail." },
    ],
  },
  cta: {
    h2: "Stop finding out at the inspection.",
    lede: "See GED on your own obligations. A short call, and your register is live by the end of it.",
    emailLabel: "Work email",
    placeholder: "you@company.com",
    button: "Book a demo",
    alt: "Not ready? Check which obligations apply to you — free →",
    mailSubject: "GED demo request",
    mailBody: "Hello, I'd like to see GED. My work email: ",
  },
  footer: { tagline: "Safety & health compliance, on time. Keep everything in the green.", product: "Product", languages: "Languages", company: "Company", address: "Verumsell SRL · Timișoara, Romania", rights: "© 2026 Verumsell SRL" },
  soon: {
    title: "Free safety obligations check — GED",
    h1: "The free obligations check is almost ready.",
    lede: "Answer a few questions about your site and get the safety obligations that apply to you, with the legal basis for each. Leave your email and we'll send it as soon as it opens — or book a demo and we'll build your register with you.",
    back: "← Back to GED",
  },
};

const ro: LandingCopy = {
  locale: "ro",
  path: "/ro",
  checkPath: "/ro/verificare-obligatii-ssm",
  meta: {
    title: "Aplicație evidență SSM și PSI: instruiri, ISCIR, termene | GED",
    description:
      "Toate termenele SSM și PSI într-un singur registru: instruiri, autorizări, verificări ISCIR, stingătoare, PRAM. Alerte cu 60, 30 și 7 zile înainte și dosarul pentru control ITM dintr-un clic.",
    ogAlt: "GED — toate obligațiile SSM în verde",
  },
  nav: { features: "Funcții", how: "Cum funcționează", inspection: "Dosar de control", check: "Verificare gratuită", faq: "Întrebări", login: "Autentificare", demo: "Programează un demo", menu: "Meniu", home: "GED — Get Expiration Date, acasă" },
  hero: {
    eyebrow: "Software pentru evidența SSM și PSI",
    h1a: "Toate obligațiile SSM,",
    h1b: "mereu în verde.",
    lede: "GED ține evidența fiecărei instruiri, verificări, autorizări și fiecărui certificat care trebuie să rămână valabil. Anunță persoana responsabilă cu 60, 30 și 7 zile înainte — pe email, Teams sau Slack — și pregătește dosarul pentru control dintr-un clic.",
    ledeShort: "Fiecare instruire, verificare și autorizare — anunțată cu 60, 30 și 7 zile înainte, pe email, Teams sau Slack.",
    ctaDemo: "Programează un demo",
    ctaCheck: "Ce obligații are firma mea?",
    proof: ["Română · Deutsch · English", "Date găzduite în UE", "Export și ștergere GDPR incluse"],
  },
  board: {
    title: "Radar conformitate · Hala 1",
    green: "94% în verde",
    rows: [
      { name: "Autorizare stivuitorist", sub: "V. Pop · autorizare", date: "18.04.2027", note: "valabil până la" },
      { name: "Stingătoare — verificare", sub: "Hala 2 · PSI", date: "30.01.2027", note: "în 33 de zile" },
    ],
    flip: { name: "Pod rulant — verificare ISCIR", sub: "Travee 4 · echipament de ridicat", before: "02.12.2026", beforeNote: "expirată", after: "02.12.2027", afterNote: "reînnoită ✓" },
    weeks: "12 săptămâni",
    teams: { from: "GED · #echipa-ssm · Teams", title: "3 obligații cer atenție", line: "Expirată: verificare ISCIR pod rulant" },
    tag: { name: "Stingător P6", place: "Hala 1", scan: "Scanează pentru stare →" },
    pack: "Dosar de control gata · 1 ZIP",
  },
  laws: "Construit pe legislația după care ești controlat",
  marquee: [
    "Instruire periodică SSM",
    "Verificare stingătoare",
    "Echipamente ISCIR",
    "Măsurători PRAM",
    "Fișe cu date de securitate",
    "Permise de lucru la înălțime",
    "Autorizări stivuitorist",
    "Înlocuire EIP",
    "Audituri ISO 45001",
    "Asigurări de răspundere",
  ],
  how: {
    eyebrow: "Cum funcționează",
    h2: "De la un Excel în care nu mai are nimeni încredere, la un registru viu — într-o după-amiază.",
    steps: [
      { t: "Răspunzi la câteva întrebări", d: "Ce produci, câți angajați ai, ce echipamente și substanțe chimice folosești. GED îți construiește registrul — cu temeiul legal pe fiecare rând." },
      { t: "Imporți ce ai deja", d: "Încarci registrul în Excel sau CSV. Coloanele sunt potrivite automat, nu retastezi nimic, fiecare dată ajunge la locul ei." },
      { t: "Scanezi certificatul", d: "Fotografiezi procesul-verbal sau certificatul cu telefonul. GED citește noua dată de expirare și atașează dovada la obligația corectă." },
      { t: "Ești anunțat la timp", d: "Responsabilul află cu 60, 30 și 7 zile înainte. Dacă ceva expiră, GED escaladează — și anunță canalul echipei." },
    ],
  },
  features: {
    eyebrow: "Funcții",
    h2: "Un singur radar pentru tot ce expiră.",
    sub: "Instruiri, verificări de echipamente, autorizări, substanțe chimice, asigurări — un registru, un semafor, un singur loc în care o dovedești.",
    today: { t: "Ziua de azi, dintr-o privire", d: "Ce a expirat, ce urmează, ce e al tău. Un trend de conformitate care arată conducerii că munca dă roade.", valid: "În termen", expiring: "Expiră", overdue: "Expirate" },
    alerts: { t: "Alerte acolo unde lucrează deja echipa", d: "Email cu 60, 30 și 7 zile înainte, un rezumat săptămânal pentru fiecare om și un mesaj zilnic în Microsoft Teams sau Slack.", chips: ["Email", "Rezumat săptămânal", "Teams", "Slack", "Calendar Outlook"] },
    scan: { t: "Scanezi în loc să tastezi", d: "Îndrepți telefonul spre procesul-verbal. GED citește data de expirare, atașează fișierul și reînnoiește obligația.", file: "PV verificare ISCIR.pdf", date: "→ 02.12.2027" },
    qr: { t: "Etichete QR pe fiecare echipament", d: "Tipărești coli A4 cu etichete. Oricine scanează una vede pe loc dacă verificarea e în termen — fără aplicație, fără cont." },
    docs: { t: "Documente redactate pentru tine", d: "Decizii de numire, fișe de instruire și cereri de reînnoire, completate din registru și gata de semnat." },
    team: { t: "Fiecare obligație are un responsabil", d: "Inviți echipa ca administrator, manager sau vizualizator. Atribui și reînnoiești în masă și vezi exact cine a schimbat ce și când." },
  },
  inspection: {
    eyebrow: "Dosar de control",
    h2: "Inspectorul ITM e la poartă. Îi dai un singur fișier.",
    lede: "Un clic construiește un ZIP cu tot ce cere un inspector de muncă, un asigurator sau un auditor ISO — iar GED îți spune dinainte ce să rezolvi mai întâi.",
    points: [
      "Un rezumat de o pagină: ce e în termen, ce expiră, ce lipsește",
      "Registrul complet și raportul de audit cu fiecare modificare",
      "Fiecare certificat, într-un dosar pe obligație, cu amprentă de integritate",
    ],
    ready: "Cât de pregătit ești acum",
    valid: "În termen",
    expiring: "Expiră",
    overdue: "Expirate",
    noProof: "Fără dovadă",
    download: "Descarcă pachetul (ZIP)",
    tree: ["pachet-inspectie-2026-12-12.zip", "├─ 00-citeste-ma.txt", "├─ 01-registru.csv", "├─ 02-raport-audit.pdf", "└─ 03-dovezi/", "   ├─ 01 Pod rulant ISCIR — Travee 4/", "   ├─ 02 Stingătoare — Hala 2/", "   └─ index-dovezi.csv · SHA-256"],
  },
  qr: {
    eyebrow: "Etichete QR de verificare",
    h2: "O etichetă care nu expiră niciodată.",
    lede: "Tipărești etichetele și le lipești pe stingătoare, poduri rulante, recipiente sub presiune și rafturi. O scanare arată verde, galben sau roșu — citit live din registru, în limba celui care scanează. Reînnoiești în GED și fiecare etichetă se actualizează singură.",
    facts: ["A4 · 24 de etichete pe coală", "Fără aplicație, fără cont", "Nu afișează niciodată date personale"],
    tagName: "Stingător P6",
    tagPlace: "Hala 1 · PSI",
    scan: "Scanează pentru stare →",
    status: "Verificare în termen",
    validUntil: "Valabil până la 30.08.2027",
    daysLeft: "încă 261 de zile",
    company: "Hala 1 · Metalica Vest SRL",
    live: "Citit acum din registrul GED",
  },
  check: {
    eyebrow: "Gratuit · fără cont",
    h2: "Ce obligații SSM are firma ta?",
    lede: "Răspunzi la câteva întrebări despre locul de muncă. Primești lista obligațiilor SSM și PSI pe care le ai, cu temeiul legal și periodicitatea fiecăreia — în PDF sau direct în GED.",
    cta: "Începe verificarea gratuită",
    progress: "Întrebarea 3 din 8",
    question: "Ce echipamente ai în firmă?",
    options: ["Stivuitoare", "Poduri rulante și macarale", "Recipiente sub presiune", "Posturi de sudură", "Schele", "Niciunul"],
    soFar: "Până acum:",
    count: "14 obligații",
    next: "Mai departe",
  },
  security: {
    eyebrow: "Securitate și GDPR",
    h2: "Date de conformitate, tratate conform.",
    lede: "GED păstrează doar ce îi trebuie unui memento: o dată, dovada și numele și emailul responsabilului.",
    items: [
      { t: "Găzduit în UE", d: "Datele și fișierele rămân într-o regiune din UE, separate pentru fiecare firmă." },
      { t: "Fiecare modificare, înregistrată", d: "Un istoric al cine a schimbat ce dată și când." },
      { t: "Export și ștergere GDPR", d: "Găsești o persoană, îi exporți datele sau o anonimizezi — în două clicuri." },
      { t: "Fără date medicale, din principiu", d: "Documentele medicale sunt recunoscute și refuzate la încărcare." },
    ],
  },
  faq: {
    eyebrow: "Întrebări",
    h2: "Ce ne întreabă responsabilii SSM",
    items: [
      { q: "Ce este o aplicație de evidență SSM?", a: "Înlocuiește tabelul Excel cu termene. GED ține toate obligațiile pe care firma trebuie să le păstreze valabile — instruiri, verificări de echipamente, autorizări, fișe cu date de securitate, asigurări — și îl anunță pe responsabil înainte să expire ceva." },
      { q: "Ce obligații poate urmări GED?", a: "Orice are o dată de valabilitate: instruirea introductiv-generală și periodică, autorizările de stivuitorist și sudor, EIP, echipamentele ISCIR (poduri rulante, recipiente sub presiune), stingătoarele, măsurătorile PRAM, fișele cu date de securitate, permisele de lucru, auditurile ISO și asigurările. Ce lipsește din catalog adaugi ca obligație proprie." },
      { q: "Pot importa registrul pe care îl am în Excel?", a: "Da. Încarci un fișier Excel sau CSV: GED potrivește coloanele și îți arată o previzualizare înainte să salveze ceva." },
      { q: "GED păstrează fișe de aptitudine sau date medicale?", a: "Nu. GED urmărește termene și dovezi, niciodată date de sănătate. Documentele medicale sunt recunoscute și refuzate la încărcare — medicina muncii are loc într-un sistem medical dedicat." },
      { q: "Funcționează în română și germană?", a: "Da. Aplicația, alertele și documentele generate sunt în română, germană și engleză, iar fiecare om lucrează în limba lui." },
      { q: "Unde sunt stocate datele?", a: "În Uniunea Europeană. Datele fiecărei firme sunt separate, iar fiecare modificare rămâne înregistrată într-un istoric de audit." },
    ],
  },
  cta: {
    h2: "Nu mai afla la control.",
    lede: "Vezi GED pe obligațiile firmei tale. O discuție scurtă, iar la final registrul tău e deja funcțional.",
    emailLabel: "Email de serviciu",
    placeholder: "nume@firma.ro",
    button: "Programează un demo",
    alt: "Nu ești gata? Verifică gratuit ce obligații SSM ai →",
    mailSubject: "Cerere demo GED",
    mailBody: "Bună ziua, aș vrea să văd GED. Emailul meu de serviciu: ",
  },
  footer: { tagline: "Conformitate SSM la timp. Totul în verde.", product: "Produs", languages: "Limbi", company: "Firmă", address: "Verumsell SRL · Timișoara, România", rights: "© 2026 Verumsell SRL" },
  soon: {
    title: "Verificare gratuită a obligațiilor SSM — GED",
    h1: "Verificarea gratuită a obligațiilor SSM e aproape gata.",
    lede: "Răspunzi la câteva întrebări despre firmă și primești obligațiile SSM și PSI care ți se aplică, cu temeiul legal pentru fiecare. Lasă-ne emailul și ți-o trimitem când se deschide — sau programează un demo și îți construim registrul împreună.",
    back: "← Înapoi la GED",
  },
};

const de: LandingCopy = {
  locale: "de",
  path: "/de",
  checkPath: "/de/arbeitsschutz-pflichten-check",
  meta: {
    title: "Prüffristen & Unterweisungen verwalten – Arbeitsschutz-Software | GED",
    description:
      "Alle Prüffristen im Arbeitsschutz an einem Ort: Unterweisungen, DGUV-Prüfungen, BetrSichV, Feuerlöscher, Gefahrstoffe. Erinnerung 60, 30 und 7 Tage vorher – per E-Mail, Teams oder Slack.",
    ogAlt: "GED — alle Pflichten im Arbeitsschutz im grünen Bereich",
  },
  nav: { features: "Funktionen", how: "So funktioniert's", inspection: "Prüfungspaket", check: "Kostenloser Pflichten-Check", faq: "FAQ", login: "Anmelden", demo: "Demo vereinbaren", menu: "Menü", home: "GED — Get Expiration Date, Startseite" },
  hero: {
    eyebrow: "Software für Arbeitsschutz und Prüffristen",
    h1a: "Jede Pflicht im Arbeitsschutz",
    h1b: "im grünen Bereich.",
    lede: "GED verwaltet jede Unterweisung, Prüfung, Genehmigung und jedes Zertifikat, das in Ihrem Betrieb gültig bleiben muss. Die verantwortliche Person erfährt es 60, 30 und 7 Tage vorher — per E-Mail, Teams oder Slack — und Ihre Unterlagen für die Prüfung sind mit einem Klick fertig.",
    ledeShort: "Jede Unterweisung, Prüfung und Genehmigung — Erinnerung 60, 30 und 7 Tage vorher per E-Mail, Teams oder Slack.",
    ctaDemo: "Demo vereinbaren",
    ctaCheck: "Welche Pflichten gelten für uns?",
    proof: ["Deutsch · Română · English", "Gehostet in der EU", "DSGVO-Export und -Löschung integriert"],
  },
  board: {
    title: "Prüfradar · Halle 1",
    green: "94 % im grünen Bereich",
    rows: [
      { name: "Staplerfahrer — Fahrauftrag", sub: "J. Keßler · Befähigung", date: "18.04.2027", note: "gültig bis" },
      { name: "Feuerlöscher — Prüfung", sub: "Halle 2 · Brandschutz", date: "30.01.2027", note: "in 33 Tagen" },
    ],
    flip: { name: "Brückenkran — wiederkehrende Prüfung", sub: "Feld 4 · Hebezeug", before: "02.12.2026", beforeNote: "überfällig", after: "02.12.2027", afterNote: "erneuert ✓" },
    weeks: "12 Wochen",
    teams: { from: "GED · #arbeitsschutz · Teams", title: "3 Pflichten brauchen Aufmerksamkeit", line: "Überfällig: Prüfung Brückenkran" },
    tag: { name: "Feuerlöscher P6", place: "Halle 1", scan: "Scannen: Status →" },
    pack: "Prüfungspaket fertig · 1 ZIP",
  },
  laws: "Gebaut auf den Regeln, nach denen Sie geprüft werden",
  marquee: [
    "Unterweisungen",
    "Feuerlöscherprüfung",
    "Krane & Hebezeuge",
    "Prüfung elektrischer Anlagen",
    "Sicherheitsdatenblätter",
    "Erlaubnisscheine",
    "Staplerfahrer-Befähigung",
    "PSA-Austausch",
    "ISO-45001-Audits",
    "Haftpflichtversicherung",
  ],
  how: {
    eyebrow: "So funktioniert's",
    h2: "Von der Excel-Liste, der keiner mehr traut, zum lebenden Register — an einem Nachmittag.",
    steps: [
      { t: "Ein paar Fragen beantworten", d: "Was Sie herstellen, wie viele Beschäftigte, welche Geräte und Gefahrstoffe. GED baut Ihr Register — mit der Rechtsgrundlage in jeder Zeile." },
      { t: "Vorhandenes importieren", d: "Laden Sie Ihre Excel- oder CSV-Liste hoch. Die Spalten werden zugeordnet, nichts wird abgetippt, jedes Datum landet am richtigen Ort." },
      { t: "Zertifikat scannen", d: "Fotografieren Sie den Prüfbericht mit dem Handy. GED liest das neue Ablaufdatum und legt den Nachweis bei der richtigen Pflicht ab." },
      { t: "Rechtzeitig erinnert werden", d: "Die verantwortliche Person erfährt es 60, 30 und 7 Tage vorher. Läuft etwas ab, eskaliert GED — und informiert den Team-Kanal." },
    ],
  },
  features: {
    eyebrow: "Funktionen",
    h2: "Ein Radar für alles, was abläuft.",
    sub: "Unterweisungen, Geräteprüfungen, Genehmigungen, Gefahrstoffe, Versicherungen — ein Register, eine Ampel, ein Ort für den Nachweis.",
    today: { t: "Der Tag auf einen Blick", d: "Was überfällig ist, was als Nächstes kommt, was Ihres ist. Ein Trend, der der Geschäftsführung zeigt, dass sich die Arbeit lohnt.", valid: "Gültig", expiring: "Läuft ab", overdue: "Überfällig" },
    alerts: { t: "Erinnerungen dort, wo Ihr Team arbeitet", d: "E-Mail 60, 30 und 7 Tage vorher, eine Montagsübersicht pro Person und eine tägliche Nachricht in Microsoft Teams oder Slack.", chips: ["E-Mail", "Wochenübersicht", "Teams", "Slack", "Outlook-Kalender"] },
    scan: { t: "Scannen statt abtippen", d: "Halten Sie das Handy auf den Prüfbericht. GED liest das Ablaufdatum, hängt die Datei an und erneuert die Pflicht.", file: "Prüfbericht Brückenkran.pdf", date: "→ 02.12.2027" },
    qr: { t: "QR-Etiketten an jedem Gerät", d: "Drucken Sie A4-Etikettenbögen. Wer eines scannt, sieht sofort, ob die Prüfung noch gültig ist — ohne App, ohne Anmeldung." },
    docs: { t: "Unterlagen, die sich selbst schreiben", d: "Bestellungen, Unterweisungsnachweise und Prüfaufträge, aus dem Register befüllt und bereit zur Unterschrift." },
    team: { t: "Jede Pflicht hat eine verantwortliche Person", d: "Laden Sie Ihr Team als Admin, Manager oder Leser ein. Zuweisen und erneuern in einem Schritt — und sehen, wer wann was geändert hat." },
  },
  inspection: {
    eyebrow: "Prüfungspaket",
    h2: "Die Aufsicht steht vor der Tür. Geben Sie ihr eine Datei.",
    lede: "Ein Klick erstellt ein ZIP mit allem, was Gewerbeaufsicht, Berufsgenossenschaft, Versicherer oder ISO-Auditor sehen wollen — und GED sagt Ihnen vorher, was zuerst zu erledigen ist.",
    points: [
      "Eine Übersicht auf einer Seite: gültig, läuft ab, fehlt",
      "Das vollständige Register und der Prüfbericht mit jeder Änderung",
      "Jeder Nachweis in einem Ordner pro Pflicht, mit manipulationssicherer Prüfsumme",
    ],
    ready: "Wie bereit Sie gerade sind",
    valid: "Gültig",
    expiring: "Läuft ab",
    overdue: "Überfällig",
    noProof: "Ohne Nachweis",
    download: "Paket herunterladen (ZIP)",
    tree: ["pruefungspaket-2026-12-12.zip", "├─ 00-lies-mich.txt", "├─ 01-register.csv", "├─ 02-pruefbericht.pdf", "└─ 03-nachweise/", "   ├─ 01 Brückenkran — Feld 4/", "   ├─ 02 Feuerlöscher — Halle 2/", "   └─ nachweis-index.csv · SHA-256"],
  },
  qr: {
    eyebrow: "QR-Prüfetiketten",
    h2: "Ein Prüfetikett, das nie veraltet.",
    lede: "Drucken Sie die Etiketten und kleben Sie sie an Feuerlöscher, Krane, Druckbehälter und Regale. Ein Scan zeigt Grün, Gelb oder Rot — live aus Ihrem Register, in der Sprache der scannenden Person. Erneuern Sie in GED, und jedes Etikett ist sofort aktuell.",
    facts: ["A4 · 24 Etiketten pro Bogen", "Ohne App, ohne Anmeldung", "Zeigt nie personenbezogene Daten"],
    tagName: "Feuerlöscher P6",
    tagPlace: "Halle 1 · Brandschutz",
    scan: "Scannen: Status →",
    status: "Prüfung gültig",
    validUntil: "Gültig bis 30.08.2027",
    daysLeft: "noch 261 Tage",
    company: "Halle 1 · Metallbau Weber GmbH",
    live: "Live aus dem GED-Register",
  },
  check: {
    eyebrow: "Kostenlos · ohne Konto",
    h2: "Welche Pflichten im Arbeitsschutz gelten für Ihren Betrieb?",
    lede: "Beantworten Sie ein paar Fragen zu Ihrem Standort. Sie erhalten die Liste der Pflichten, die für Sie gelten, mit Rechtsgrundlage und Prüfintervall — als PDF oder direkt in GED.",
    cta: "Kostenlosen Check starten",
    progress: "Frage 3 von 8",
    question: "Welche Geräte gibt es bei Ihnen?",
    options: ["Gabelstapler", "Krane & Hebezeuge", "Druckbehälter", "Schweißplätze", "Gerüste", "Nichts davon"],
    soFar: "Bisher:",
    count: "14 Pflichten",
    next: "Weiter",
  },
  security: {
    eyebrow: "Sicherheit & DSGVO",
    h2: "Compliance-Daten, compliant behandelt.",
    lede: "GED speichert nur, was eine Erinnerung braucht: ein Datum, den Nachweis und Name und E-Mail der verantwortlichen Person.",
    items: [
      { t: "Gehostet in der EU", d: "Daten und Dateien bleiben in einer EU-Region, getrennt pro Unternehmen." },
      { t: "Jede Änderung protokolliert", d: "Ein Änderungsprotokoll: wer welches Datum wann geändert hat." },
      { t: "DSGVO-Export und -Löschung", d: "Person finden, Daten exportieren oder anonymisieren — in zwei Klicks." },
      { t: "Keine Gesundheitsdaten, aus Prinzip", d: "Medizinische Dokumente werden beim Hochladen erkannt und abgewiesen." },
    ],
  },
  faq: {
    eyebrow: "FAQ",
    h2: "Was Fachkräfte für Arbeitssicherheit uns fragen",
    items: [
      { q: "Was ist eine Software für Prüffristen im Arbeitsschutz?", a: "Sie ersetzt die Excel-Liste mit Ablaufdaten. GED verwaltet jede Pflicht, die in Ihrem Betrieb gültig bleiben muss — Unterweisungen, Geräteprüfungen, Genehmigungen, Sicherheitsdatenblätter, Versicherungen — und erinnert die verantwortliche Person, bevor etwas abläuft." },
      { q: "Welche Pflichten kann GED verwalten?", a: "Alles mit einem Gültigkeitsdatum: Erst- und Wiederholungsunterweisungen, Befähigungen und Fahraufträge, PSA, Krane und Druckbehälter nach BetrSichV, Feuerlöscher, Prüfungen elektrischer Anlagen und Betriebsmittel nach DGUV Vorschrift 3, Sicherheitsdatenblätter, Erlaubnisscheine, ISO-Audits und Versicherungen. Was im Katalog fehlt, legen Sie als eigene Pflicht an." },
      { q: "Kann ich meine bestehende Excel-Liste importieren?", a: "Ja. Laden Sie eine Excel- oder CSV-Datei hoch: GED ordnet die Spalten zu und zeigt eine Vorschau, bevor etwas gespeichert wird." },
      { q: "Speichert GED arbeitsmedizinische Daten?", a: "Nein. GED verwaltet Fristen und Nachweise, nie Gesundheitsdaten. Medizinische Dokumente werden beim Hochladen erkannt und abgewiesen — Arbeitsmedizin gehört in ein eigenes medizinisches System." },
      { q: "Gibt es GED auf Deutsch und Rumänisch?", a: "Ja. App, Erinnerungen und erzeugte Dokumente gibt es auf Deutsch, Rumänisch und Englisch, und jede Person arbeitet in ihrer Sprache." },
      { q: "Wo werden meine Daten gespeichert?", a: "In der Europäischen Union. Die Daten jedes Unternehmens sind getrennt, und jede Änderung wird protokolliert." },
    ],
  },
  cta: {
    h2: "Erfahren Sie es nicht erst bei der Prüfung.",
    lede: "Sehen Sie GED mit Ihren eigenen Pflichten. Ein kurzes Gespräch — und am Ende steht Ihr Register.",
    emailLabel: "Geschäftliche E-Mail",
    placeholder: "name@firma.de",
    button: "Demo vereinbaren",
    alt: "Noch nicht so weit? Prüfen Sie kostenlos, welche Pflichten gelten →",
    mailSubject: "GED Demo-Anfrage",
    mailBody: "Guten Tag, ich möchte GED kennenlernen. Meine geschäftliche E-Mail: ",
  },
  footer: { tagline: "Arbeitsschutz-Fristen, rechtzeitig. Alles im grünen Bereich.", product: "Produkt", languages: "Sprachen", company: "Unternehmen", address: "Verumsell SRL · Timișoara, Rumänien", rights: "© 2026 Verumsell SRL" },
  soon: {
    title: "Kostenloser Pflichten-Check Arbeitsschutz — GED",
    h1: "Der kostenlose Pflichten-Check ist fast fertig.",
    lede: "Beantworten Sie ein paar Fragen zu Ihrem Betrieb und erhalten Sie die Pflichten im Arbeitsschutz, die für Sie gelten, mit Rechtsgrundlage. Hinterlassen Sie Ihre E-Mail, wir schicken den Link, sobald er online ist — oder vereinbaren Sie eine Demo, und wir bauen Ihr Register gemeinsam.",
    back: "← Zurück zu GED",
  },
};

export const LANDING_COPY: Record<LandingLocale, LandingCopy> = { en, ro, de };

export const LAWS = ["Legea 319/2006", "HG 1425/2006", "ISCIR", "Legea 307/2006 · PSI", "ArbSchG", "BetrSichV", "DGUV", "ISO 45001"];

export const SITE_URL = "https://getexpirationdate.com";
export const CONTACT_EMAIL = "contact@verumsell.com";
