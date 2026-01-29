/*
  Warnings:

  - The values [PENDING,DISETUJUI] on the enum `StatusPengajuan` will be removed. If these variants are still used in the database, this will fail.
  - Added the required column `perangkatDaerahId` to the `Pegawai` table without a default value. This is not possible if the table is not empty.
  - Added the required column `bidangId` to the `Pengajuan` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "StatusPengajuan_new" AS ENUM ('PENGAJUAN', 'PERJALANAN_DINAS', 'PELAPORAN', 'PENCAIRAN', 'DITOLAK');
ALTER TABLE "public"."Pengajuan" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Pengajuan" ALTER COLUMN "status" TYPE "StatusPengajuan_new" USING ("status"::text::"StatusPengajuan_new");
ALTER TYPE "StatusPengajuan" RENAME TO "StatusPengajuan_old";
ALTER TYPE "StatusPengajuan_new" RENAME TO "StatusPengajuan";
DROP TYPE "public"."StatusPengajuan_old";
ALTER TABLE "Pengajuan" ALTER COLUMN "status" SET DEFAULT 'PENGAJUAN';
COMMIT;

-- AlterTable
ALTER TABLE "Pegawai" ADD COLUMN     "bidangId" INTEGER,
ADD COLUMN     "perangkatDaerahId" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "Pengajuan" ADD COLUMN     "bidangId" INTEGER NOT NULL,
ADD COLUMN     "totalBiayaRiil" DECIMAL(15,2),
ADD COLUMN     "urlBuktiKuitansi" TEXT,
ADD COLUMN     "urlLaporan" TEXT,
ALTER COLUMN "status" SET DEFAULT 'PENGAJUAN';

-- CreateTable
CREATE TABLE "Bidang" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "paguAnggaran" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "paguTerpakai" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "perangkatDaerahId" INTEGER NOT NULL,

    CONSTRAINT "Bidang_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Bidang" ADD CONSTRAINT "Bidang_perangkatDaerahId_fkey" FOREIGN KEY ("perangkatDaerahId") REFERENCES "PerangkatDaerah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pegawai" ADD CONSTRAINT "Pegawai_perangkatDaerahId_fkey" FOREIGN KEY ("perangkatDaerahId") REFERENCES "PerangkatDaerah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pegawai" ADD CONSTRAINT "Pegawai_bidangId_fkey" FOREIGN KEY ("bidangId") REFERENCES "Bidang"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pengajuan" ADD CONSTRAINT "Pengajuan_bidangId_fkey" FOREIGN KEY ("bidangId") REFERENCES "Bidang"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
