ALTER TABLE "Pengajuan" ADD COLUMN "penerimaNip" TEXT;
ALTER TABLE "Pengajuan" ADD CONSTRAINT "Pengajuan_penerimaNip_fkey" FOREIGN KEY ("penerimaNip") REFERENCES "Pegawai"("nip") ON DELETE SET NULL ON UPDATE CASCADE;
