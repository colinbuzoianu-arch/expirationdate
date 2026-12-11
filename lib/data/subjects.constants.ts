// Kept apart from subjects.ts (which imports the Prisma client) so client
// components — the sandbox's subjects view — can import the order too.

import type { SubjectType } from "@prisma/client";

export const SUBJECT_TYPE_ORDER: readonly SubjectType[] = [
  "PERSON",
  "ASSET",
  "SITE",
  "CHEMICAL",
  "DOCUMENT",
];
