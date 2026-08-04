-- AlterTable
ALTER TABLE "Obligation" ADD COLUMN     "catalogueId" TEXT;

-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "intakeAnswers" JSONB;

-- CreateIndex
CREATE INDEX "Obligation_tenantId_catalogueId_idx" ON "Obligation"("tenantId", "catalogueId");
