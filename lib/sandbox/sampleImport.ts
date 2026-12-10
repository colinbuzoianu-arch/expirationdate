// The "use the sample file" shortcut on the sandbox import page. Deliberately
// messy, the way a real SME register is: localised headers, three different
// date formats in one column, a free-text frequency column, an unrecognised
// type that has to fall back to "Other", one row with no title and one with
// an impossible date. The point of the import preview is that it catches
// exactly this before anything is saved, so every sample has to contain it.
//
// One file per sandbox, equally messy in all three — a German visitor must
// hit the same mapping problems a Romanian one does, or the walkthrough
// quietly becomes easier than their own spreadsheet.

import type { Locale } from "@/lib/i18n";

const ro = `Denumire,Tip,Zona,Valabil pana la,Valabil de la,Frecventa,Temei legal,Responsabil
Instruire periodica SSM - Montaj,Training,Montaj,15.03.2027,15.09.2026,6 luni,HG 1425/2006 art. 95-100,elena.munteanu@metalicavest.ro
Verificare ISCIR - Macara pivotanta 1t,ISCIR,Mentenanta,2027-04-02,2026-04-02,anual,"PT R1-2010, Legea 64/2008",victor.sandu@metalicavest.ro
Autorizare stivuitorist - Gabriel Toma,Permit,Depozit,30/06/2027,30.06.2025,2 ani,PT R1-2010 anexa 1,elena.munteanu@metalicavest.ro
Verificare stingatoare - Hala 2,Fire,PSI,2027-01-20,2026-07-20,6 luni,Legea 307/2006,victor.sandu@metalicavest.ro
Revizuire FDS - Soda caustica,Chemical,Laborator,2027-02-11,2026-02-11,anual,Regulament (CE) 1907/2006 art. 31,
Verificare PRAM - Hala 2,Electrical,Mentenanta,2026-12-05,2025-12-05,anual,I7-2011,victor.sandu@metalicavest.ro
Instruire PSI - Personal nou,Fire,PSI,2027-05-18,,anual,OMAI 712/2005,
Control medical periodic programare,Altceva,Administrativ,2027-03-01,2026-03-01,anual,,
,Training,Montaj,2027-07-01,,anual,HG 1425/2006,
Verificare centuri - lot B,PPE,Depozit,31.02.2027,,anual,HG 1048/2006 art. 13,victor.sandu@metalicavest.ro
`;

const de = `Bezeichnung,Typ,Bereich,Gültig bis,Gültig ab,Turnus,Rechtsgrundlage,Verantwortlich
Jährliche Unterweisung Arbeitsschutz - Montage,Training,Montage,15.03.2027,15.09.2026,halbjährlich,ArbSchG § 12 Abs. 1,katrin.brandt@metallbau-weber.de
Wiederkehrende Prüfung - Schwenkkran 1 t,Equipment,Instandhaltung,2027-04-02,2026-04-02,jährlich,"BetrSichV § 14, DGUV Vorschrift 52",juergen.kessler@metallbau-weber.de
Fahrausweis Flurförderzeuge - Tobias Stark,Permit,Lager,30/06/2027,30.06.2025,alle 2 Jahre,DGUV Grundsatz 308-001,daniel.ritter@metallbau-weber.de
Prüfung Feuerlöscher - Halle 2,Fire,Brandschutz,2027-01-20,2026-07-20,alle 2 Jahre,ASR A2.2; DIN 14406-4,juergen.kessler@metallbau-weber.de
Überprüfung Sicherheitsdatenblatt - Natronlauge,Chemical,Oberflächentechnik,2027-02-11,2026-02-11,jährlich,REACH-VO (EG) 1907/2006 Art. 31,
Prüfung ortsveränderlicher Betriebsmittel - Halle 2,Electrical,Instandhaltung,2026-12-05,2025-12-05,halbjährlich,DGUV Vorschrift 3 § 5,juergen.kessler@metallbau-weber.de
Brandschutzunterweisung - neue Beschäftigte,Fire,Brandschutz,2027-05-18,,jährlich,ASR A2.2 Abschnitt 7,
Begehung mit der Fachkraft für Arbeitssicherheit,Keine Angabe,Verwaltung,2027-03-01,2026-03-01,jährlich,,
,Training,Montage,2027-07-01,,jährlich,ArbSchG § 12,
Sachkundigenprüfung Auffanggurte - Charge B,PPE,Lager,31.02.2027,,jährlich,DGUV Regel 112-198,juergen.kessler@metallbau-weber.de
`;

const en = `Title,Type,Area,Valid until,Valid from,Frequency,Legal basis,Owner
Annual safety briefing - assembly,Training,Assembly,15.03.2027,15.09.2026,every 6 months,ArbSchG § 12 Abs. 1,katrin.brandt@metallbau-weber.de
Periodic inspection - 1 t jib crane,Equipment,Maintenance,2027-04-02,2026-04-02,annually,"BetrSichV § 14, DGUV Vorschrift 52",juergen.kessler@metallbau-weber.de
Forklift licence - Tobias Stark,Permit,Warehouse,30/06/2027,30.06.2025,every 2 years,DGUV Grundsatz 308-001,daniel.ritter@metallbau-weber.de
Fire extinguisher inspection - Halle 2,Fire,Fire safety,2027-01-20,2026-07-20,every 2 years,ASR A2.2; DIN 14406-4,juergen.kessler@metallbau-weber.de
Safety data sheet review - caustic soda,Chemical,Surface treatment,2027-02-11,2026-02-11,annually,REACH-VO (EG) 1907/2006 Art. 31,
Portable equipment test - Halle 2,Electrical,Maintenance,2026-12-05,2025-12-05,every 6 months,DGUV Vorschrift 3 § 5,juergen.kessler@metallbau-weber.de
Fire safety briefing - new starters,Fire,Fire safety,2027-05-18,,annually,ASR A2.2 Abschnitt 7,
Site walk with the safety officer,No idea,Administration,2027-03-01,2026-03-01,annually,,
,Training,Assembly,2027-07-01,,annually,ArbSchG § 12,
Fall-arrest harness check - batch B,PPE,Warehouse,31.02.2027,,annually,DGUV Regel 112-198,juergen.kessler@metallbau-weber.de
`;

export const SAMPLE_IMPORT_CSV: Record<Locale, string> = { ro, de, en };

export function sampleImportCsv(locale: Locale): string {
  return SAMPLE_IMPORT_CSV[locale] ?? ro;
}
