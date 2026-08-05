-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "alertsEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "alertRecipient" TEXT;

-- CreateTable
CREATE TABLE "AlertLog" (
    "id" TEXT NOT NULL,
    "obligationId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "validUntil" TIMESTAMP(3) NOT NULL,
    "sentTo" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "messageId" TEXT,

    CONSTRAINT "AlertLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AlertLog_obligationId_type_idx" ON "AlertLog"("obligationId", "type");

-- CreateIndex
CREATE INDEX "AlertLog_tenantId_sentAt_idx" ON "AlertLog"("tenantId", "sentAt");

-- AddForeignKey
ALTER TABLE "AlertLog" ADD CONSTRAINT "AlertLog_obligationId_fkey" FOREIGN KEY ("obligationId") REFERENCES "Obligation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlertLog" ADD CONSTRAINT "AlertLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RLS: deny-by-default, same convention as every other table (see the
-- 20260804065400_rls migration header comment). Prisma (the `postgres` role)
-- is unaffected; this only blocks anon/authenticated, who have no legitimate
-- reason to touch AlertLog directly.
ALTER TABLE "AlertLog" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "AlertLog" FROM anon, authenticated;
