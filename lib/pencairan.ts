import { jumlahkan } from "./rencanaKas.ts";

type Milik = { pegawaiNip: string };
interface RincianBiaya {
    kendaraan: (Milik & { harga: unknown })[];
    penginapan: (Milik & { totalHarga: unknown })[];
    biayaPegawai: (Milik & { jumlah: unknown })[];
}

/** Biaya riil satu pelaksana: transportasi, penginapan, dan biaya harian. */
export function biayaPelaksana(p: RincianBiaya, nip: string) {
    const milik = <T extends Milik>(daftar: T[]) => daftar.filter((x) => x.pegawaiNip === nip);
    return jumlahkan([...milik(p.kendaraan).map((x) => Number(x.harga)), ...milik(p.penginapan).map((x) => Number(x.totalHarga)), ...milik(p.biayaPegawai).map((x) => Number(x.jumlah))]);
}

/** Satu SPPD atau satu belanja; tanggal hanya terisi untuk belanja, karena tanggal bayar perjalanan dinas tidak dicatat. */
export interface KelompokBayar {
    id: string;
    label: string;
    tanggal: string;
    kode: string;
    baris: { uraian: string[]; jumlah: number }[];
}

export const JENIS_PENCAIRAN = { perjadin: "Perjalanan Dinas", belanja: "Belanja", semua: "Pengeluaran" } as const;

/** Tujuan seperti di SPPD: "A", "A dan B", "A, B dan C" */
export const gabungTujuan = (t: string[]) => (t.length < 2 ? t[0] ?? "-" : `${t.slice(0, -1).join(", ")} dan ${t.at(-1)}`);
