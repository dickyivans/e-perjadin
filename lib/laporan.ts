import { BULAN, jumlahkan } from "./rencanaKas.ts";

export interface KasRekening {
    kode: string;
    uraian: string;
    pagu: number;
    /** Dua belas nilai, Januari sampai Desember */
    rencana: number[];
    realisasi: number[];
}

const TRIWULAN = ["I", "II", "III", "IV"];

/** Pilihan periode: "1" sampai "12" untuk bulan, "tw1" sampai "tw4" untuk triwulan. */
export const PERIODE = [
    ...TRIWULAN.map((t, i) => ({ kode: `tw${i + 1}`, label: `Triwulan ${t}`, awal: i * 3 + 1, akhir: i * 3 + 3 })),
    ...BULAN.map((b, i) => ({ kode: `${i + 1}`, label: `Bulan ${b}`, awal: i + 1, akhir: i + 1 })),
];

export const bagian = (nilai: number, dari: number) => (dari > 0 ? nilai / dari : 0);

/** Baris laporan keuangan untuk bulan awal sampai akhir (1-12), ditambah baris jumlah. */
export function laporanKeuangan(rekening: KasRekening[], tanpaRekening: number[], paguSub: number, awal: number, akhir: number) {
    const hitung = (r: KasRekening) => {
        const lalu = jumlahkan(r.realisasi.slice(0, awal - 1)), kini = jumlahkan(r.realisasi.slice(awal - 1, akhir));
        const total = jumlahkan([lalu, kini]);
        return { kode: r.kode, uraian: r.uraian, pagu: r.pagu, rencana: jumlahkan(r.rencana.slice(0, akhir)), lalu, kini, total, sisa: jumlahkan([r.pagu, -total]) };
    };
    const baris = rekening.map(hitung);
    // Tanpa baris ini jumlah realisasi tidak cocok dengan dashboard
    const lepas = hitung({ kode: "", uraian: "Perjalanan dinas tanpa rekening", pagu: 0, rencana: [], realisasi: tanpaRekening });
    if (lepas.total) baris.push(lepas);
    const jumlah = (k: "rencana" | "lalu" | "kini" | "total") => jumlahkan(baris.map((b) => b[k]));
    const total = jumlah("total");
    // Pagu sub kegiatan dipakai langsung supaya tetap benar saat rincian DPA belum diisi
    return { baris, jumlah: { pagu: paguSub, rencana: jumlah("rencana"), lalu: jumlah("lalu"), kini: jumlah("kini"), total, sisa: jumlahkan([paguSub, -total]) } };
}

/** Nilai terakhir yang sudah dilaporkan sampai bulan akhir; angka kinerja kumulatif, jadi tetap berlaku sampai ada laporan baru. */
export function terakhir(daftar: { bulan: number; nilai: number | null }[], akhir: number) {
    let hasil: { bulan: number; nilai: number } | null = null;
    for (const d of daftar) if (d.nilai !== null && d.bulan <= akhir && d.bulan > (hasil?.bulan ?? 0)) hasil = { bulan: d.bulan, nilai: d.nilai };
    return hasil;
}
