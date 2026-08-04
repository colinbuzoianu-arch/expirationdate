import { PrismaClient } from "@prisma/client";

// Importable only from lib/data/* and prisma/seed*.ts — see the header comment
// in lib/data/index.ts for why. Enforced by the no-restricted-imports ESLint
// rule in .eslintrc.json, not just by convention.

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
