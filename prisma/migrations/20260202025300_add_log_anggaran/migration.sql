-- CreateTable
CREATE TABLE "LogAnggaran" (
    "id" TEXT NOT NULL,
    "subKegiatanId" INTEGER NOT NULL,
    "pengajuanId" TEXT,
    "jumlah" DECIMAL(15,2) NOT NULL,
    "tipe" TEXT NOT NULL DEFAULT 'PENGURANGAN',
    "keterangan" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogAnggaran_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "LogAnggaran" ADD CONSTRAINT "LogAnggaran_subKegiatanId_fkey" FOREIGN KEY ("subKegiatanId") REFERENCES "SubKegiatan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogAnggaran" ADD CONSTRAINT "LogAnggaran_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE SET NULL ON UPDATE CASCADE;
