// types.ts
export interface Pegawai {
    nip: string;
    nama: string;
    jabatan: string;
}

export interface PerangkatDaerah {
    id: number;
    nama: string;
}

export interface Bidang {
    id: number;
    nama: string;
    perangkatDaerahId: number;
}

export interface SubKegiatan {
    id: number;
    nama: string;
    kodeKegiatan: string;
    bidangId: number;
    paguAnggaran: number;
    paguTerpakai: number;
    tahun: number;
    rekening: { id: number; kode: string; uraian: string; pagu: number; realisasi: number; dipesan: number }[]; // dipesan = perkiraan pengajuan lain yang belum dilaporkan
}

export interface ActionResponse {
    success?: boolean;
    error?: string;
}