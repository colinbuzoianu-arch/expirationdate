// Stand-in for lib/documents/generate.ts. The real generator asks Claude for
// the draft; the sandbox is public and logged-out, so it must never reach an
// API that costs money per click. These are fixed Romanian scaffolds filled
// from the obligation's own context — the same shape, the same "this is a
// draft, check it" framing, no model call.

import { getTemplatesForCountry } from "@/lib/documents/templates";
import type { DocumentTemplate } from "@/lib/documents/types";
import type { SandboxObligation } from "./seed";

export function sandboxTemplates(): DocumentTemplate[] {
  return getTemplatesForCountry("RO");
}

const DISCLAIMER = "*Ciornă generată de GED. Verifică și adaptează înainte de aprobare.*";

function head(title: string, o: SandboxObligation, template: DocumentTemplate): string {
  const bits = [
    o.area ? `**Zonă:** ${o.area}` : null,
    o.legalBasis ? `**Temei legal:** ${o.legalBasis}` : null,
    `**Subiect:** ${o.subjectLabel}`,
  ].filter(Boolean);

  return `# ${title}\n\n${bits.join(" · ")}\n**Revizuire:** ${
    template.reviewRecurrence === "P6M" ? "la fiecare 6 luni" : "anual"
  }\n`;
}

export function buildSandboxDocument(
  o: SandboxObligation,
  template: DocumentTemplate
): { title: string; legalBasis: string; body: string } {
  const title = `${template.label} — ${o.title}`;
  const legalBasis = o.legalBasis ?? "—";

  let sections: string;

  switch (template.type) {
    case "instructiune_proprie_ssm":
      sections = `
## 1. Scop
Stabilește regulile de securitate pentru „${o.title}”${o.area ? `, în zona ${o.area}` : ""}.

## 2. Domeniu de aplicare
Se aplică întregului personal implicat în activitatea descrisă, inclusiv
personalului firmelor terțe care execută lucrări în această zonă.

## 3. Riscuri identificate
- [completează riscurile specifice constatate la evaluarea de riscuri]
- [completează]

## 4. Măsuri de prevenire
- Echipament individual de protecție obligatoriu: [completează]
- Verificări înainte de începerea lucrului: [completează]
- Interdicții explicite: [completează]

## 5. Obligațiile lucrătorului
Respectă instrucțiunea, folosește EIP-ul primit și raportează imediat
conducătorului locului de muncă orice defecțiune sau situație periculoasă.

## 6. Acțiune în caz de urgență
Oprește activitatea, anunță conducătorul locului de muncă și, dacă este
necesar, apelează 112.

## 7. Verificarea cunoștințelor
Însușirea acestei instrucțiuni se consemnează în fișa individuală de
instruire SSM.
`;
      break;

    case "fisa_instruire":
      sections = `
## 1. Tema instruirii
${o.title}

## 2. Participanți
${o.subjectLabel}

## 3. Durata
[completează — minim 2 ore pentru instruirea periodică]

## 4. Conținut tematic
1. Temeiul legal și obligațiile angajatorului și ale lucrătorului
2. Riscurile specifice locului de muncă
3. Măsurile de prevenire și protecție aplicabile
4. Utilizarea corectă a echipamentului individual de protecție
5. Acordarea primului ajutor și comportamentul în caz de urgență

## 5. Material folosit
- Instrucțiuni proprii SSM aplicabile
- Fișe cu date de securitate, acolo unde se lucrează cu substanțe chimice

## 6. Verificarea însușirii
Test scris / chestionar oral, consemnat în fișa individuală de instruire.
`;
      break;

    case "risk_assessment_scaffold":
      sections = `
## 1. Identificarea locului de muncă
${o.subjectLabel}${o.area ? ` — ${o.area}` : ""}

## 2. Componentele sistemului de muncă
| Componentă | Descriere |
| --- | --- |
| Executant | [completează] |
| Sarcina de muncă | [completează] |
| Mijloace de producție | [completează] |
| Mediul de muncă | [completează] |

## 3. Lista factorilor de risc
| Nr. | Factor de risc | Consecință | Clasa de gravitate | Clasa de probabilitate | Nivel de risc |
| --- | --- | --- | --- | --- | --- |
| 1 | [completează] | | | | |
| 2 | | | | | |

## 4. Nivelul de risc global
[se calculează după completarea tabelului]

## 5. Plan de măsuri
| Nr. | Măsura | Termen | Responsabil |
| --- | --- | --- | --- |
| 1 | [completează] | | |

> Aceasta este structura evaluării, nu o evaluare completată. Factorii de risc
> și nivelurile se stabilesc la fața locului, de o persoană competentă.
`;
      break;

    default:
      // The DE templates can't be reached from an RO sandbox tenant, but a
      // generic body beats throwing if the template list ever changes.
      sections = `
## Conținut
[completează]
`;
  }

  return {
    title,
    legalBasis,
    body: `${head(title, o, template)}${sections}\n---\n${DISCLAIMER}`,
  };
}

/**
 * Stand-in for the certificate reader (lib/ocr/*). The real one sends the
 * evidence file to Claude vision; here the "extraction" is derived from the
 * obligation it is attached to, which is what makes the Apply step land on a
 * believable date.
 */
export function simulateCertificateRead(o: SandboxObligation): {
  validUntil: string;
  issuedOn?: string;
  issuer: string;
  reference: string;
  confidence: "high" | "medium" | "low";
} {
  const issuerByType: Partial<Record<SandboxObligation["type"], string>> = {
    ISCIR: "RENAR / ISCIR-CERT",
    ELECTRICAL: "Verlab Electric SRL",
    FIRE_SAFETY: "Pirostop Service SRL",
    EQUIPMENT_INSPECTION: "Tehnic Verif SRL",
    TRAINING: "Metalica Vest SRL — serviciu intern SSM",
    AUTHORIZATION: "Centrul de formare Profesional Vest",
    ISO_AUDIT: "TÜV Austria România",
  };

  return {
    validUntil: o.validUntil,
    issuedOn: o.validFrom ?? undefined,
    issuer: issuerByType[o.type] ?? "Organism autorizat",
    reference: `PV-${o.id.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(-6)}/${
      (o.validFrom ?? o.validUntil).slice(0, 4)
    }`,
    confidence: "high",
  };
}
