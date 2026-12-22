-- CreateTable
CREATE TABLE "IndikatorKinerja" (
    "id" SERIAL NOT NULL,
    "subKegiatanId" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "satuan" TEXT NOT NULL,
    "target" DECIMAL(15,2) NOT NULL,

    CONSTRAINT "IndikatorKinerja_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CapaianIndikator" (
    "indikatorId" INTEGER NOT NULL,
    "bulan" INTEGER NOT NULL,
    "nilai" DECIMAL(15,2) NOT NULL,

    CONSTRAINT "CapaianIndikator_pkey" PRIMARY KEY ("indikatorId","bulan")
);

-- CreateTable
CREATE TABLE "KinerjaBulanan" (
    "subKegiatanId" INTEGER NOT NULL,
    "bulan" INTEGER NOT NULL,
    "targetFisik" DECIMAL(5,2),
    "realisasiFisik" DECIMAL(5,2),
    "kendala" TEXT,
    "tindakLanjut" TEXT,

    CONSTRAINT "KinerjaBulanan_pkey" PRIMARY KEY ("subKegiatanId","bulan")
);

-- CreateIndex
CREATE INDEX "IndikatorKinerja_subKegiatanId_idx" ON "IndikatorKinerja"("subKegiatanId");

-- AddForeignKey
ALTER TABLE "IndikatorKinerja" ADD CONSTRAINT "IndikatorKinerja_subKegiatanId_fkey" FOREIGN KEY ("subKegiatanId") REFERENCES "SubKegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapaianIndikator" ADD CONSTRAINT "CapaianIndikator_indikatorId_fkey" FOREIGN KEY ("indikatorId") REFERENCES "IndikatorKinerja"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KinerjaBulanan" ADD CONSTRAINT "KinerjaBulanan_subKegiatanId_fkey" FOREIGN KEY ("subKegiatanId") REFERENCES "SubKegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
