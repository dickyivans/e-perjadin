-- CreateEnum
CREATE TYPE "MetodeBayar" AS ENUM ('UP', 'GU', 'TU', 'LS');

-- CreateTable
CREATE TABLE "Belanja" (
    "id" TEXT NOT NULL,
    "rekeningId" INTEGER NOT NULL,
    "tanggal" DATE NOT NULL,
    "uraian" TEXT NOT NULL,
    "penerima" TEXT NOT NULL,
    "noBukti" TEXT,
    "metode" "MetodeBayar" NOT NULL,
    "jumlah" DECIMAL(15,2) NOT NULL,
    "ppn" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "pph" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "urlBukti" TEXT,
    "pptkNip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Belanja_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Belanja_rekeningId_tanggal_idx" ON "Belanja"("rekeningId", "tanggal");

-- AddForeignKey
ALTER TABLE "Belanja" ADD CONSTRAINT "Belanja_rekeningId_fkey" FOREIGN KEY ("rekeningId") REFERENCES "RekeningBelanja"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Belanja" ADD CONSTRAINT "Belanja_pptkNip_fkey" FOREIGN KEY ("pptkNip") REFERENCES "Pegawai"("nip") ON DELETE SET NULL ON UPDATE CASCADE;
