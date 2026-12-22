/** Types for serialized pengajuan detail data (after JSON.parse of Prisma result) */

import type { StatusPengajuan } from "@prisma/client";

export interface PegawaiBasic {
    nip: string;
    nama: string;
}

export interface TujuanItem {
    id?: string;
    namaKota: string;
}

export interface PegawaiOnPengajuanItem {
    pegawaiNip: string;
    pegawai: PegawaiBasic;
}

export interface KendaraanItem {
    id: string;
    pegawaiNip: string;
    jenis: string;
    dari: string;
    tujuan: string;
    namaTravel?: string;
    tiketUrl?: string;
    harga: number;
    pegawai?: PegawaiBasic;
}

export interface PenginapanItem {
    id: string;
    pegawaiNip: string;
    namaHotel: string;
    kota: string;
    jumlahMalam: number;
    hargaPerMalam: number;
    checkIn: string;
    checkOut: string;
    totalHarga: number;
    bookingUrl?: string;
    pegawai?: PegawaiBasic;
}

export interface PengajuanDetailData {
    id: string;
    status: StatusPengajuan;
    uraianKegiatan: string;
    noSuratTugas?: string;
    noSPPD?: string;
    urlSuratTugas?: string;
    urlSPPD?: string;
    urlLaporan?: string | null;
    urlBuktiKuitansi?: string;
    jumlahHari: number;
    tglMulai: string;
    tglSelesai: string;
    pegawai: PegawaiOnPengajuanItem[];
    tujuan: TujuanItem[];
    kendaraan: KendaraanItem[];
    penginapan: PenginapanItem[];
    biayaPegawai: BiayaTambahanPegawaiItem[];
    perangkatDaerah: { nama: string };
    rekening?: { kode: string; uraian: string } | null;
    perkiraanBiaya?: string | number | null;
    totalBiayaRiil?: string | number | null;
    subKegiatan?: {
        nama: string;
        tahun: number;
        bidang?: { nama: string };
    };
}

export interface BiayaTambahanPegawaiItem {
    id: string;
    pegawaiNip: string;
    jumlah: number;
    keterangan?: string;
    pegawai?: PegawaiBasic;
}

