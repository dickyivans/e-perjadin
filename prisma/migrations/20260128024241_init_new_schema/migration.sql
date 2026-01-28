/*
  Warnings:

  - The primary key for the `Kendaraan` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `PegawaiOnPengajuan` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `Pengajuan` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `Penginapan` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- DropForeignKey
ALTER TABLE "Kendaraan" DROP CONSTRAINT "Kendaraan_pengajuanId_fkey";

-- DropForeignKey
ALTER TABLE "PegawaiOnPengajuan" DROP CONSTRAINT "PegawaiOnPengajuan_pengajuanId_fkey";

-- DropForeignKey
ALTER TABLE "Penginapan" DROP CONSTRAINT "Penginapan_pengajuanId_fkey";

-- AlterTable
ALTER TABLE "Kendaraan" DROP CONSTRAINT "Kendaraan_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "pengajuanId" SET DATA TYPE TEXT,
ADD CONSTRAINT "Kendaraan_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "Kendaraan_id_seq";

-- AlterTable
ALTER TABLE "PegawaiOnPengajuan" DROP CONSTRAINT "PegawaiOnPengajuan_pkey",
ALTER COLUMN "pengajuanId" SET DATA TYPE TEXT,
ADD CONSTRAINT "PegawaiOnPengajuan_pkey" PRIMARY KEY ("pengajuanId", "pegawaiNip");

-- AlterTable
ALTER TABLE "Pengajuan" DROP CONSTRAINT "Pengajuan_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "Pengajuan_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "Pengajuan_id_seq";

-- AlterTable
ALTER TABLE "Penginapan" DROP CONSTRAINT "Penginapan_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "pengajuanId" SET DATA TYPE TEXT,
ADD CONSTRAINT "Penginapan_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "Penginapan_id_seq";

-- AddForeignKey
ALTER TABLE "PegawaiOnPengajuan" ADD CONSTRAINT "PegawaiOnPengajuan_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kendaraan" ADD CONSTRAINT "Kendaraan_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penginapan" ADD CONSTRAINT "Penginapan_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
