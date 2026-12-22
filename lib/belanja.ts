export const METODE = { UP: "Uang Persediaan", GU: "Ganti Uang", TU: "Tambahan Uang", LS: "Langsung" } as const;
export type Metode = keyof typeof METODE;

export interface BelanjaInput {
    rekeningId: string;
    tanggal: string; // yyyy-mm-dd
    uraian: string;
    penerima: string;
    noBukti: string;
    metode: string;
    jumlah: string;
    ppn: string;
    pph: string;
    pptkNip: string;
    urlBukti: string;
    /** Kontrak yang dibayar; kosong bila bukan pembayaran kontrak */
    pengadaanId: string;
}

const uang = (v: unknown) => (v === "" || v == null ? 0 : Number(v));
const uangValid = (n: number) => Number.isFinite(n) && n >= 0 && n < 1e13;

/** Hanya berkas hasil unggahan aplikasi, supaya tautan bukti tidak bisa diisi alamat sembarang. */
export const urlUnggahanValid = (url: string) => /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(url);

/** Periksa isian belanja dari klien; mengembalikan pesan error atau data siap simpan. */
export function periksaBelanja(input: BelanjaInput) {
    const teks = (v: unknown) => String(v ?? "").trim();
    const rekeningId = Number(input?.rekeningId);
    const uraian = teks(input?.uraian);
    const penerima = teks(input?.penerima);
    const metode = teks(input?.metode);
    const isoTanggal = teks(input?.tanggal);
    const tanggal = new Date(`${isoTanggal}T00:00:00Z`);
    const jumlah = uang(input?.jumlah), ppn = uang(input?.ppn), pph = uang(input?.pph);
    const urlBukti = teks(input?.urlBukti);

    if (!Number.isInteger(rekeningId) || rekeningId <= 0) return { error: "Rekening belanja wajib dipilih." };
    if (!uraian || !penerima) return { error: "Uraian dan penerima wajib diisi." };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoTanggal) || isNaN(tanggal.getTime())) return { error: "Tanggal tidak valid." };
    if (!Object.hasOwn(METODE, metode)) return { error: "Cara pembayaran wajib dipilih." };
    if (!uangValid(jumlah) || jumlah === 0) return { error: "Jumlah belanja harus lebih dari nol." };
    if (!uangValid(ppn) || !uangValid(pph) || ppn + pph >= jumlah) return { error: "Potongan pajak harus lebih kecil dari jumlah belanja." };
    if (urlBukti && !urlUnggahanValid(urlBukti)) return { error: "Berkas bukti tidak valid." };

    return {
        data: {
            rekeningId, tanggal, uraian, penerima, metode: metode as Metode, jumlah, ppn, pph,
            noBukti: teks(input.noBukti) || null,
            pptkNip: teks(input.pptkNip) || null,
            urlBukti: urlBukti || null,
            pengadaanId: teks(input.pengadaanId) || null,
        },
    };
}
