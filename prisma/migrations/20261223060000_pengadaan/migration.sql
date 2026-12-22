-- CreateTable
CREATE TABLE "Pengadaan" (
    "id" TEXT NOT NULL,
    "rekeningId" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "metode" TEXT NOT NULL,
    "kodeRup" TEXT,
    "hps" DECIMAL(15,2),
    "penyedia" TEXT,
    "noKontrak" TEXT,
    "tglKontrak" DATE,
    "tglSelesai" DATE,
    "nilai" DECIMAL(15,2),
    "urlKontrak" TEXT,
    "noBast" TEXT,
    "tglBast" DATE,
    "urlBast" TEXT,

    CONSTRAINT "Pengadaan_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Belanja" ADD COLUMN "pengadaanId" TEXT;

-- CreateIndex
CREATE INDEX "Pengadaan_rekeningId_idx" ON "Pengadaan"("rekeningId");

-- CreateIndex
CREATE INDEX "Belanja_pengadaanId_idx" ON "Belanja"("pengadaanId");

-- AddForeignKey
ALTER TABLE "Pengadaan" ADD CONSTRAINT "Pengadaan_rekeningId_fkey" FOREIGN KEY ("rekeningId") REFERENCES "RekeningBelanja"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Belanja" ADD CONSTRAINT "Belanja_pengadaanId_fkey" FOREIGN KEY ("pengadaanId") REFERENCES "Pengadaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
