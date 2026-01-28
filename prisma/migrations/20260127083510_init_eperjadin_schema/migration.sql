-- CreateEnum
CREATE TYPE "StatusPengajuan" AS ENUM ('PENDING', 'DISETUJUI', 'DITOLAK');

-- CreateTable
CREATE TABLE "PerangkatDaerah" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,

    CONSTRAINT "PerangkatDaerah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pengajuan" (
    "id" SERIAL NOT NULL,
    "noUrut" INTEGER NOT NULL,
    "perangkatDaerahId" INTEGER NOT NULL,
    "noSuratTugas" TEXT NOT NULL,
    "urlSuratTugas" TEXT,
    "noSPPD" TEXT NOT NULL,
    "urlSPPD" TEXT,
    "tglMulai" TIMESTAMP(3) NOT NULL,
    "tglSelesai" TIMESTAMP(3) NOT NULL,
    "jumlahHari" INTEGER NOT NULL,
    "asal" TEXT NOT NULL,
    "tujuan" TEXT NOT NULL,
    "jenisPerjadin" TEXT NOT NULL,
    "uraianKegiatan" TEXT NOT NULL,
    "status" "StatusPengajuan" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pengajuan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pegawai" (
    "nip" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "jabatan" TEXT NOT NULL,
    "pangkatGol" TEXT NOT NULL,

    CONSTRAINT "Pegawai_pkey" PRIMARY KEY ("nip")
);

-- CreateTable
CREATE TABLE "PegawaiOnPengajuan" (
    "pengajuanId" INTEGER NOT NULL,
    "pegawaiNip" TEXT NOT NULL,

    CONSTRAINT "PegawaiOnPengajuan_pkey" PRIMARY KEY ("pengajuanId","pegawaiNip")
);

-- CreateTable
CREATE TABLE "Kendaraan" (
    "id" SERIAL NOT NULL,
    "pengajuanId" INTEGER NOT NULL,
    "jenis" TEXT NOT NULL,
    "dari" TEXT NOT NULL,
    "tujuan" TEXT NOT NULL,
    "namaTravel" TEXT,
    "tiketUrl" TEXT,
    "harga" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "Kendaraan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Penginapan" (
    "id" SERIAL NOT NULL,
    "pengajuanId" INTEGER NOT NULL,
    "namaHotel" TEXT NOT NULL,
    "kota" TEXT NOT NULL,
    "checkIn" TIMESTAMP(3) NOT NULL,
    "checkOut" TIMESTAMP(3) NOT NULL,
    "jumlahMalam" INTEGER NOT NULL,
    "hargaPerMalam" DECIMAL(12,2) NOT NULL,
    "totalHarga" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "Penginapan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PerangkatDaerah_nama_key" ON "PerangkatDaerah"("nama");

-- AddForeignKey
ALTER TABLE "Pengajuan" ADD CONSTRAINT "Pengajuan_perangkatDaerahId_fkey" FOREIGN KEY ("perangkatDaerahId") REFERENCES "PerangkatDaerah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PegawaiOnPengajuan" ADD CONSTRAINT "PegawaiOnPengajuan_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PegawaiOnPengajuan" ADD CONSTRAINT "PegawaiOnPengajuan_pegawaiNip_fkey" FOREIGN KEY ("pegawaiNip") REFERENCES "Pegawai"("nip") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kendaraan" ADD CONSTRAINT "Kendaraan_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penginapan" ADD CONSTRAINT "Penginapan_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "Pengajuan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
