-- Referensi jabatan; pegawai menunjuk ke namanya, jadi teks jabatan yang ada tetap terbaca
CREATE TABLE "Jabatan" (
    "nama" TEXT NOT NULL,
    "jenis" TEXT,
    "eselon" TEXT,

    CONSTRAINT "Jabatan_pkey" PRIMARY KEY ("nama")
);

INSERT INTO "Jabatan" ("nama") SELECT DISTINCT "jabatan" FROM "Pegawai";

CREATE INDEX "Pegawai_jabatan_idx" ON "Pegawai"("jabatan");

ALTER TABLE "Pegawai" ADD CONSTRAINT "Pegawai_jabatan_fkey" FOREIGN KEY ("jabatan") REFERENCES "Jabatan"("nama") ON DELETE RESTRICT ON UPDATE CASCADE;
