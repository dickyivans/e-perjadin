/*
  Warnings:

  - You are about to drop the column `biayaTambahan` on the `Pengajuan` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[namaKota]` on the table `TujuanPerjadin` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `pegawaiNip` to the `Kendaraan` table without a default value. This is not possible if the table is not empty.
  - Added the required column `pegawaiNip` to the `Penginapan` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Kendaraan" ADD COLUMN     "pegawaiNip" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "PegawaiOnPengajuan" ADD COLUMN     "biayaTambahan" INTEGER DEFAULT 0,
ADD COLUMN     "keteranganTambahan" TEXT;

-- AlterTable
ALTER TABLE "Pengajuan" DROP COLUMN "biayaTambahan",
ADD COLUMN     "biayaTambahanGlobal" DECIMAL(15,2) DEFAULT 0;

-- AlterTable
ALTER TABLE "Penginapan" ADD COLUMN     "pegawaiNip" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "PerangkatDaerah" ADD COLUMN     "alamat" TEXT,
ADD COLUMN     "email" VARCHAR(255),
ADD COLUMN     "faks" VARCHAR(20),
ADD COLUMN     "kodepos" VARCHAR(10),
ADD COLUMN     "telp" VARCHAR(20),
ADD COLUMN     "website" VARCHAR(255);

-- CreateTable
CREATE TABLE "BiayaTambahanPegawai" (
    "id" TEXT NOT NULL,
    "pengajuanId" TEXT NOT NULL,
    "pegawaiNip" TEXT NOT NULL,
    "jumlah" DECIMAL(15,2) NOT NULL,
    "keterangan" TEXT,

    CONSTRAINT "BiayaTambahanPegawai_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TujuanPerjadin_namaKota_key" ON "TujuanPerjadin"("namaKota");

-- AddForeignKey
ALTER TABLE "Kendaraan" ADD CONSTRAINT "Kendaraan_pegawaiNip_fkey" FOREIGN KEY ("pegawaiNip") REFERENCES "Pegawai"("nip") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penginapan" ADD CONSTRAINT "Penginapan_pegawaiNip_fkey" FOREIGN KEY ("pegawaiNip") REFERENCES "Pegawai"("nip") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BiayaTambahanPegawai" ADD CONSTRAINT "BiayaTambahanPegawai_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BiayaTambahanPegawai" ADD CONSTRAINT "BiayaTambahanPegawai_pegawaiNip_fkey" FOREIGN KEY ("pegawaiNip") REFERENCES "Pegawai"("nip") ON DELETE RESTRICT ON UPDATE CASCADE;
