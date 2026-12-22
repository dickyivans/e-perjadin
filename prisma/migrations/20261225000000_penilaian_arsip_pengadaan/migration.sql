-- AlterTable
ALTER TABLE "Pengadaan" ADD COLUMN "penilaian" JSONB;

-- AlterTable
ALTER TABLE "BerkasSpj" ADD COLUMN "pengadaanId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "BerkasSpj_pengadaanId_nama_key" ON "BerkasSpj"("pengadaanId", "nama");

-- AddForeignKey
ALTER TABLE "BerkasSpj" ADD CONSTRAINT "BerkasSpj_pengadaanId_fkey" FOREIGN KEY ("pengadaanId") REFERENCES "Pengadaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
