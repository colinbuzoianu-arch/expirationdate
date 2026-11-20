// The "use the sample file" shortcut on the sandbox import page. Deliberately
// messy, the way a real SME register is: Romanian headers, three different
// date formats in one column, a free-text frequency column, an unrecognised
// type that has to fall back to "Personalizat", one row with no title and one
// with an impossible date. The point of the import preview is that it catches
// exactly this before anything is saved, so the sample has to contain it.

export const SAMPLE_IMPORT_CSV = `Denumire,Tip,Zona,Valabil pana la,Valabil de la,Frecventa,Temei legal,Responsabil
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
