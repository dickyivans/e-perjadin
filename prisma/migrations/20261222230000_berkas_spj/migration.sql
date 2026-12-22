-- CreateTable
CREATE TABLE "BerkasSpj" (
    "id" TEXT NOT NULL,
    "belanjaId" TEXT,
    "pengajuanId" TEXT,
    "nama" TEXT NOT NULL,
    "url" TEXT,
    "tidakPerlu" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "BerkasSpj_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BerkasSpj_belanjaId_nama_key" ON "BerkasSpj"("belanjaId", "nama");

-- CreateIndex
CREATE UNIQUE INDEX "BerkasSpj_pengajuanId_nama_key" ON "BerkasSpj"("pengajuanId", "nama");

-- AddForeignKey
ALTER TABLE "BerkasSpj" ADD CONSTRAINT "BerkasSpj_belanjaId_fkey" FOREIGN KEY ("belanjaId") REFERENCES "Belanja"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BerkasSpj" ADD CONSTRAINT "BerkasSpj_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
