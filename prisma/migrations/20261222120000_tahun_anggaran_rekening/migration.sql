-- DropIndex
DROP INDEX "SubKegiatan_kodeKegiatan_key";

-- AlterTable
-- Semua sub kegiatan yang sudah ada adalah anggaran 2026
ALTER TABLE "SubKegiatan" ADD COLUMN     "tahun" INTEGER NOT NULL DEFAULT 2026;
ALTER TABLE "SubKegiatan" ALTER COLUMN "tahun" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Pengajuan" ADD COLUMN     "rekeningId" INTEGER;

-- CreateTable
CREATE TABLE "RekeningBelanja" (
    "id" SERIAL NOT NULL,
    "subKegiatanId" INTEGER NOT NULL,
    "kode" TEXT NOT NULL,
    "uraian" TEXT NOT NULL,
    "pagu" DECIMAL(15,2) NOT NULL,

    CONSTRAINT "RekeningBelanja_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RekeningBelanja_subKegiatanId_kode_key" ON "RekeningBelanja"("subKegiatanId", "kode");

-- CreateIndex
CREATE UNIQUE INDEX "SubKegiatan_kodeKegiatan_tahun_key" ON "SubKegiatan"("kodeKegiatan", "tahun");

-- AddForeignKey
ALTER TABLE "RekeningBelanja" ADD CONSTRAINT "RekeningBelanja_subKegiatanId_fkey" FOREIGN KEY ("subKegiatanId") REFERENCES "SubKegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pengajuan" ADD CONSTRAINT "Pengajuan_rekeningId_fkey" FOREIGN KEY ("rekeningId") REFERENCES "RekeningBelanja"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
