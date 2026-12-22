export interface BarisRekening {
    id?: number;
    kode: string;
    uraian: string;
    pagu: number;
}

export const tahunValid = (t: unknown) => Number.isInteger(Number(t)) && Number(t) >= 2020 && Number(t) <= 2100;

/** Kode untuk kuitansi/SPPD. Sub kegiatan lama menyimpan "kodeSub-kodeRekening" dalam satu kolom. */
export function kodeRekeningLengkap(kodeKegiatan: string, kodeRekening?: string | null) {
    return kodeRekening ? `${kodeKegiatan.split("-")[0]}-${kodeRekening}` : kodeKegiatan;
}

/** Pesan penolakan bila biaya melebihi sisa rekening; null bila cukup. dipesan = perkiraan pengajuan lain yang belum dilaporkan. */
export function tolakLebih(kode: string, sisa: number, biaya: number, dipesan = 0) {
    const rp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
    // Dibulatkan ke sen supaya selisih desimal komputer tidak dianggap kelebihan
    const lebih = Math.round((biaya + dipesan - sisa) * 100) / 100;
    if (lebih <= 0) return null;
    return `Total biaya ${rp(biaya)} melebihi sisa rekening ${kode} (${rp(sisa)}${dipesan > 0 ? `, ${rp(dipesan)} di antaranya untuk pengajuan lain` : ""}). Kurangi biayanya atau minta pagunya ditambah di Rincian DPA.`;
}

/** Periksa rincian DPA kiriman klien; mengembalikan pesan error atau baris yang sudah dirapikan. */
export function periksaRekening(input: unknown): { error: string } | { baris: BarisRekening[] } {
    if (!Array.isArray(input)) return { error: "Format rincian DPA tidak valid" };
    const baris: BarisRekening[] = [];
    const kodeTerpakai = new Set<string>();
    const idTerpakai = new Set<number>();
    for (const b of input) {
        const kode = String(b?.kode ?? "").trim();
        const uraian = String(b?.uraian ?? "").trim();
        const pagu = b?.pagu === "" || b?.pagu == null ? NaN : Number(b.pagu);
        if (!kode || !uraian) return { error: "Kode rekening dan uraian wajib diisi di setiap baris" };
        if (!Number.isFinite(pagu) || pagu < 0 || pagu >= 1e13) return { error: `Pagu rekening ${kode} tidak valid` };
        if (kodeTerpakai.has(kode)) return { error: `Kode rekening ${kode} diisi lebih dari sekali` };
        kodeTerpakai.add(kode);
        const id = b.id == null ? undefined : Number(b.id);
        if (id !== undefined) {
            if (!Number.isInteger(id) || idTerpakai.has(id)) return { error: `Baris rekening ${kode} tidak valid` };
            idTerpakai.add(id);
        }
        baris.push({ id, kode, uraian, pagu });
    }
    return { baris };
}
