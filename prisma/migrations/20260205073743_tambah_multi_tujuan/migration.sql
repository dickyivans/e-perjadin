/*
  Warnings:

  - You are about to drop the column `tujuan` on the `Pengajuan` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Bidang" ADD COLUMN     "kodeSurat" TEXT;

-- AlterTable
ALTER TABLE "Pengajuan" DROP COLUMN "tujuan";

-- CreateTable
CREATE TABLE "TujuanPerjadin" (
    "id" TEXT NOT NULL,
    "namaKota" TEXT NOT NULL,
    "pengajuanId" TEXT NOT NULL,

    CONSTRAINT "TujuanPerjadin_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "TujuanPerjadin" ADD CONSTRAINT "TujuanPerjadin_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
