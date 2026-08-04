import type { IntakeQuestion } from "./types";

// Ten questions, one screen, no wizard — a wizard adds friction without
// adding clarity. Labels are i18n keys into lib/i18n/app.en.ts (RO/DE
// translations land with the setup UI, not before).
export const INTAKE_QUESTIONS: IntakeQuestion[] = [
  {
    id: "country",
    label: "intake.country.label",
    type: "select",
    options: [
      { value: "RO", label: "Romania" },
      { value: "DE", label: "Germany" },
      { value: "AT", label: "Austria" },
      { value: "CH", label: "Switzerland" },
    ],
  },
  {
    id: "industry",
    label: "intake.industry.label",
    type: "select",
    options: [
      { value: "manufacturing_metal", label: "Manufacturing — metal" },
      { value: "manufacturing_food", label: "Manufacturing — food" },
      { value: "manufacturing_wood", label: "Manufacturing — wood" },
      { value: "manufacturing_chemical", label: "Manufacturing — chemical" },
      { value: "manufacturing_plastic", label: "Manufacturing — plastic" },
      { value: "manufacturing_general", label: "Manufacturing — general" },
      { value: "logistics_warehouse", label: "Logistics / warehouse" },
      { value: "construction", label: "Construction" },
      { value: "office_admin", label: "Office / admin" },
      { value: "retail", label: "Retail" },
      { value: "other", label: "Other" },
    ],
  },
  {
    id: "headcount",
    label: "intake.headcount.label",
    type: "number",
    helpText: "intake.headcount.help",
  },
  {
    id: "sites",
    label: "intake.sites.label",
    type: "number",
    helpText: "intake.sites.help",
  },
  {
    id: "has_lifting_equipment",
    label: "intake.has_lifting_equipment.label",
    type: "boolean",
  },
  {
    id: "lifting_types",
    label: "intake.lifting_types.label",
    type: "multiselect",
    options: [
      { value: "overhead_crane", label: "Overhead crane" },
      { value: "gantry_crane", label: "Gantry crane" },
      { value: "forklift", label: "Forklift" },
      { value: "elevator", label: "Elevator" },
      { value: "platform", label: "Work platform" },
      { value: "hoist", label: "Hoist" },
    ],
    showIf: { field: "has_lifting_equipment", equals: true },
  },
  {
    id: "has_pressure_vessels",
    label: "intake.has_pressure_vessels.label",
    type: "boolean",
  },
  {
    id: "has_chemicals",
    label: "intake.has_chemicals.label",
    type: "boolean",
  },
  {
    id: "has_work_at_height",
    label: "intake.has_work_at_height.label",
    type: "boolean",
  },
  {
    id: "has_electrical_installations",
    label: "intake.has_electrical_installations.label",
    type: "boolean",
  },
];
