-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "market" TEXT NOT NULL DEFAULT 'RO',
ADD COLUMN     "ocrExtractionLimit" INTEGER NOT NULL DEFAULT 50,
ADD COLUMN     "ocrExtractionsThisMonth" INTEGER NOT NULL DEFAULT 0;
