// Mock data so the demo dashboard renders with no database.
// Replace with real Prisma queries (scoped by tenant) when the data layer is wired.

export type Status = "valid" | "soon" | "overdue";

export interface Obligation {
  id: string;
  name: string;
  sub: string;
  area: string;
  category: string;
  validUntil: string;
  status: Status;
  note: string; // short status note, e.g. "33 days" / "VALID" / "OVERDUE"
}

export const obligations: Obligation[] = [
  {
    id: "wah-crewb",
    name: "Work-at-height authorization",
    sub: "Crew B · permit",
    area: "Maintenance",
    category: "Permits",
    validUntil: "2026-07-10",
    status: "overdue",
    note: "OVERDUE",
  },
  {
    id: "fire-hall2",
    name: "Fire extinguishers — inspection",
    sub: "Hall 2 · PSI",
    area: "Facilities",
    category: "Equipment",
    validUntil: "2026-08-30",
    status: "soon",
    note: "33 days",
  },
  {
    id: "ppe-harness",
    name: "Fall-arrest harnesses ×12",
    sub: "PPE service life",
    area: "Maintenance",
    category: "PPE",
    validUntil: "2026-09-15",
    status: "soon",
    note: "49 days",
  },
  {
    id: "forklift-pop",
    name: "Forklift operator — re-evaluation",
    sub: "V. Pop · training",
    area: "Logistics",
    category: "Training",
    validUntil: "2027-04-18",
    status: "valid",
    note: "VALID",
  },
  {
    id: "crane-iscir",
    name: "Overhead crane — ISCIR revision",
    sub: "Bay 4 · equipment",
    area: "Production",
    category: "Equipment",
    validUntil: "2026-11-02",
    status: "valid",
    note: "VALID",
  },
  {
    id: "sds-solvents",
    name: "SDS review — solvents store",
    sub: "chemical safety",
    area: "EHS",
    category: "Chemicals",
    validUntil: "2027-01-15",
    status: "valid",
    note: "VALID",
  },
];

export const counts = {
  valid: 38,
  soon: 6,
  overdue: 2,
};
