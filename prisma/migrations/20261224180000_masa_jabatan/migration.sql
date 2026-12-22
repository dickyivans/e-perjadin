-- CreateTable
CREATE TABLE "MasaJabatan" (
    "id" SERIAL NOT NULL,
    "perangkatDaerahId" INTEGER NOT NULL,
    "jabatan" TEXT NOT NULL,
    "nip" TEXT NOT NULL,
    "mulai" DATE NOT NULL,

    CONSTRAINT "MasaJabatan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MasaJabatan_perangkatDaerahId_jabatan_mulai_key" ON "MasaJabatan"("perangkatDaerahId", "jabatan", "mulai");

-- AddForeignKey
ALTER TABLE "MasaJabatan" ADD CONSTRAINT "MasaJabatan_perangkatDaerahId_fkey" FOREIGN KEY ("perangkatDaerahId") REFERENCES "PerangkatDaerah"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasaJabatan" ADD CONSTRAINT "MasaJabatan_nip_fkey" FOREIGN KEY ("nip") REFERENCES "Pegawai"("nip") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Pejabat sekarang dianggap menjabat sejak awal data
INSERT INTO "MasaJabatan" ("perangkatDaerahId", "jabatan", "nip", "mulai")
SELECT "perangkatDaerahId", "role", "nip", DATE '2000-01-01' FROM "Pegawai" WHERE "role" IN ('ADMIN_DINAS', 'BENDAHARA_DINAS')
ON CONFLICT DO NOTHING;
