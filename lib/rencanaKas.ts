export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export interface RencanaRekening {
    rekeningId: number;
    /** Dua belas nilai, Januari sampai Desember */
    bulan: number[];
}

const bulatkan = (n: number) => Math.round(n * 100) / 100;
export const jumlahkan = (nilai: number[]) => bulatkan(nilai.reduce((t, n) => t + n, 0));

/** Bagi pagu rata ke 12 bulan dalam rupiah bulat; sisa pembagian masuk Desember. */
export function bagiRata(pagu: number) {
    const perBulan = Math.floor(pagu / 12);
    return BULAN.map((_, i) => (i < 11 ? perBulan : bulatkan(pagu - perBulan * 11)));
}

/** Periksa rencana kas kiriman klien; mengembalikan pesan error atau data siap simpan. */
export function periksaRencanaKas(input: unknown): { error: string } | { data: RencanaRekening[] } {
    if (!Array.isArray(input) || input.length === 0) return { error: "Format rencana kas tidak valid." };
    const data: RencanaRekening[] = [];
    const terpakai = new Set<number>();
    for (const r of input) {
        const rekeningId = Number(r?.rekeningId);
        if (!Number.isInteger(rekeningId) || rekeningId <= 0 || terpakai.has(rekeningId)) return { error: "Rekening tidak valid." };
        if (!Array.isArray(r.bulan) || r.bulan.length !== 12) return { error: "Rencana harus berisi 12 bulan." };
        const bulan = Array.from(r.bulan, (v) => (v === "" || v == null ? 0 : bulatkan(Number(v))));
        const salah = bulan.findIndex((n) => !Number.isFinite(n) || n < 0 || n >= 1e13);
        if (salah >= 0) return { error: `Jumlah bulan ${BULAN[salah]} tidak valid.` };
        terpakai.add(rekeningId);
        data.push({ rekeningId, bulan });
    }
    return { data };
}
