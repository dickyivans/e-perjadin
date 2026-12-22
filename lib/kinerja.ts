import { BULAN } from "./rencanaKas.ts";

export interface TargetInput {
    /** Dua belas persen kumulatif, Januari sampai Desember; kosong = belum ditetapkan */
    fisik: string[];
    indikator: { id?: number; nama: string; satuan: string; target: string }[];
}
export interface LaporanInput {
    bulan: number;
    realisasiFisik: string;
    kendala: string;
    tindakLanjut: string;
    capaian: { indikatorId: number; nilai: string }[];
}

const teks = (v: unknown) => String(v ?? "").trim();
/** null = kosong, NaN = tidak valid */
const angka = (v: unknown, maks: number) => {
    if (teks(v) === "") return null;
    const n = Math.round(Number(v) * 100) / 100;
    return n >= 0 && n <= maks ? n : NaN;
};
const MAKS = 9_999_999_999_999;

/** Persen kumulatif tidak boleh turun; mengembalikan pesan untuk bulan pertama yang turun. */
export function periksaKumulatif(persen: (number | null)[]) {
    let terakhir = -1;
    for (let i = 0; i < persen.length; i++) {
        const n = persen[i];
        if (n === null) continue;
        if (terakhir >= 0 && n < persen[terakhir]!) return `${BULAN[i]} (${n}%) lebih kecil dari ${BULAN[terakhir]} (${persen[terakhir]}%). Persen fisik dihitung kumulatif.`;
        terakhir = i;
    }
    return null;
}

export function periksaTarget(input: TargetInput) {
    if (!Array.isArray(input?.fisik) || input.fisik.length !== 12 || !Array.isArray(input.indikator)) return { error: "Format target tidak valid." };
    const fisik = Array.from(input.fisik, (v) => angka(v, 100));
    const salah = fisik.findIndex((n) => Number.isNaN(n));
    if (salah >= 0) return { error: `Target ${BULAN[salah]} harus antara 0 dan 100 persen.` };
    const turun = periksaKumulatif(fisik);
    if (turun) return { error: turun };

    const indikator: { id?: number; nama: string; satuan: string; target: number }[] = [];
    for (const x of input.indikator) {
        const nama = teks(x?.nama), satuan = teks(x?.satuan), target = angka(x?.target, MAKS);
        if (!nama || !satuan) return { error: "Nama dan satuan indikator wajib diisi." };
        if (!target) return { error: `Target indikator ${nama} harus lebih dari nol.` };
        const id = x.id == null ? undefined : Number(x.id);
        if (id !== undefined && (!Number.isInteger(id) || indikator.some((i) => i.id === id))) return { error: `Indikator ${nama} tidak valid.` };
        indikator.push({ id, nama, satuan, target });
    }
    return { data: { fisik, indikator } };
}

export function periksaLaporan(input: LaporanInput) {
    const bulan = Number(input?.bulan);
    if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12 || !Array.isArray(input.capaian)) return { error: "Bulan laporan tidak valid." };
    const realisasiFisik = angka(input.realisasiFisik, 100);
    if (Number.isNaN(realisasiFisik)) return { error: "Realisasi fisik harus antara 0 dan 100 persen." };
    const kendala = teks(input.kendala) || null, tindakLanjut = teks(input.tindakLanjut) || null;
    if ((kendala?.length ?? 0) > 2000 || (tindakLanjut?.length ?? 0) > 2000) return { error: "Kendala dan tindak lanjut maksimal 2.000 huruf." };

    const capaian: { indikatorId: number; nilai: number | null }[] = [];
    for (const c of input.capaian) {
        const indikatorId = Number(c?.indikatorId), nilai = angka(c?.nilai, MAKS);
        if (!Number.isInteger(indikatorId) || capaian.some((x) => x.indikatorId === indikatorId) || Number.isNaN(nilai)) return { error: "Capaian indikator tidak valid." };
        capaian.push({ indikatorId, nilai });
    }
    return { data: { bulan, realisasiFisik, kendala, tindakLanjut, capaian } };
}
