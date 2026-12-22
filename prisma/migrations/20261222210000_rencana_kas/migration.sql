-- CreateTable
CREATE TABLE "RencanaKas" (
    "rekeningId" INTEGER NOT NULL,
    "bulan" INTEGER NOT NULL,
    "jumlah" DECIMAL(15,2) NOT NULL,

    CONSTRAINT "RencanaKas_pkey" PRIMARY KEY ("rekeningId","bulan")
);

-- AddForeignKey
ALTER TABLE "RencanaKas" ADD CONSTRAINT "RencanaKas_rekeningId_fkey" FOREIGN KEY ("rekeningId") REFERENCES "RekeningBelanja"("id") ON DELETE CASCADE ON UPDATE CASCADE;
