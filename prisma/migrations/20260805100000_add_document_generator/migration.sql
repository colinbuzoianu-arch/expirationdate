-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "docGenerationsThisMonth" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "docGenerationLimit" INTEGER NOT NULL DEFAULT 100;

-- CreateTable
CREATE TABLE "GeneratedDocument" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "obligationId" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "legalBasis" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "reviewObligationId" TEXT,

    CONSTRAINT "GeneratedDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GeneratedDocument_reviewObligationId_key" ON "GeneratedDocument"("reviewObligationId");

-- CreateIndex
CREATE INDEX "GeneratedDocument_tenantId_idx" ON "GeneratedDocument"("tenantId");

-- CreateIndex
CREATE INDEX "GeneratedDocument_obligationId_idx" ON "GeneratedDocument"("obligationId");

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_obligationId_fkey" FOREIGN KEY ("obligationId") REFERENCES "Obligation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_reviewObligationId_fkey" FOREIGN KEY ("reviewObligationId") REFERENCES "Obligation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RLS: deny-by-default, same convention as every other table (see the
-- 20260804065400_rls migration header comment). Prisma (the `postgres` role)
-- is unaffected; this only blocks anon/authenticated, who have no legitimate
-- reason to touch GeneratedDocument directly.
ALTER TABLE "GeneratedDocument" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "GeneratedDocument" FROM anon, authenticated;
