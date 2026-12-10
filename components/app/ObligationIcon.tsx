// The one place an ObligationType becomes a picture. Keyed by type rather
// than by category because the types are what people recognise — a crane
// inspection and an electrical check are both "Equipment", but a wrench and
// a bolt read differently at a glance. Category chips borrow the icon of
// their first type, so a category never needs its own entry here.
//
// No emoji anywhere: they render differently on every platform and can't be
// coloured with a token.

import {
  FileCheck,
  FileText,
  Flame,
  FlaskConical,
  Gauge,
  GraduationCap,
  HardHat,
  IdCard,
  Shield,
  ShieldCheck,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ObligationType } from "@prisma/client";
import { CATEGORY_TYPES, type Category } from "@/lib/domain/categories";
import type { Status } from "@/lib/domain/status";

const BY_TYPE: Record<ObligationType, LucideIcon> = {
  TRAINING: GraduationCap,
  PPE: HardHat,
  EQUIPMENT_INSPECTION: Wrench,
  ISCIR: Gauge,
  FIRE_SAFETY: Flame,
  ELECTRICAL: Zap,
  SDS_REVIEW: FlaskConical,
  ISO_AUDIT: FileCheck,
  WORK_AT_HEIGHT: IdCard,
  AUTHORIZATION: IdCard,
  INSURANCE: ShieldCheck,
  CUSTOM: FileText,
};

export function iconForType(type: ObligationType): LucideIcon {
  return BY_TYPE[type] ?? FileText;
}

export function iconForCategory(category: Category): LucideIcon {
  return iconForType(CATEGORY_TYPES[category][0]);
}

/** Every filter chip has an icon; "all" is the only one without a type. */
export const AllCategoriesIcon = Shield;

const TILE_CLASS: Record<Status | "neutral", string> = {
  overdue: "t-over",
  soon: "t-soon",
  valid: "t-valid",
  neutral: "t-neutral",
};

/**
 * The rounded square an obligation wears in a list. Tinted by status with
 * the -bg/-ink token pairs, never with the bright status colours — those
 * don't pass contrast as a foreground on a light fill.
 */
export function ObligationTile({
  type,
  status = "neutral",
  size = "md",
}: {
  type: ObligationType;
  status?: Status | "neutral";
  size?: "md" | "sm";
}) {
  const Icon = iconForType(type);
  return (
    <span className={`tile${size === "sm" ? " sm" : ""} ${TILE_CLASS[status]}`} aria-hidden="true">
      <Icon size={size === "sm" ? 16 : 18} strokeWidth={1.8} />
    </span>
  );
}
