/*
  Warnings:

  - You are about to drop the column `paguAnggaran` on the `Bidang` table. All the data in the column will be lost.
  - You are about to drop the column `paguTerpakai` on the `Bidang` table. All the data in the column will be lost.
  - You are about to drop the column `bidangId` on the `Pengajuan` table. All the data in the column will be lost.
  - Added the required column `subKegiatanId` to the `Pengajuan` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Pengajuan" DROP CONSTRAINT "Pengajuan_bidangId_fkey";

-- AlterTable
ALTER TABLE "Bidang" DROP COLUMN "paguAnggaran",
DROP COLUMN "paguTerpakai";

-- AlterTable
ALTER TABLE "Pengajuan" DROP COLUMN "bidangId",
ADD COLUMN     "subKegiatanId" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "SubKegiatan" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "kodeKegiatan" TEXT NOT NULL,
    "paguAnggaran" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "paguTerpakai" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "bidangId" INTEGER NOT NULL,

    CONSTRAINT "SubKegiatan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SubKegiatan_kodeKegiatan_key" ON "SubKegiatan"("kodeKegiatan");

-- AddForeignKey
ALTER TABLE "SubKegiatan" ADD CONSTRAINT "SubKegiatan_bidangId_fkey" FOREIGN KEY ("bidangId") REFERENCES "Bidang"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pengajuan" ADD CONSTRAINT "Pengajuan_subKegiatanId_fkey" FOREIGN KEY ("subKegiatanId") REFERENCES "SubKegiatan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
