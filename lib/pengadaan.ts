import { urlUnggahanValid } from "./belanja.ts";

export const METODE_PENGADAAN = ["E-purchasing", "Pengadaan langsung", "Penunjukan langsung", "Tender cepat", "Tender", "Seleksi", "Swakelola"];

export interface PengadaanInput {
    rekeningId: string;
    nama: string;
    metode: string;
    kodeRup: string;
    hps: string;
    penyedia: string;
    noKontrak: string;
    tglKontrak: string; // yyyy-mm-dd
    tglSelesai: string;
    nilai: string;
    urlKontrak: string;
    noBast: string;
    tglBast: string;
    urlBast: string;
}

const HARI = 86_400_000;

/** Periksa isian paket pengadaan; mengembalikan pesan error atau data siap simpan. */
export function periksaPengadaan(input: PengadaanInput) {
    const teks = (k: keyof PengadaanInput) => String(input?.[k] ?? "").trim() || null;
    const salah: string[] = [];
    const uang = (k: "hps" | "nilai", label: string) => {
        if (!teks(k)) return null;
        const n = Math.round(Number(teks(k)) * 100) / 100;
        if (!(n > 0 && n < 1e13)) salah.push(`${label} harus lebih dari nol.`);
        return n;
    };
    const tanggal = (k: "tglKontrak" | "tglSelesai" | "tglBast", label: string) => {
        const iso = teks(k);
        if (!iso) return null;
        const d = new Date(`${iso}T00:00:00Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || isNaN(d.getTime())) salah.push(`${label} tidak valid.`);
        return d;
    };
    const data = {
        rekeningId: Number(input?.rekeningId),
        nama: teks("nama") ?? "", metode: teks("metode") ?? "", kodeRup: teks("kodeRup"), hps: uang("hps", "HPS"), penyedia: teks("penyedia"),
        noKontrak: teks("noKontrak"), tglKontrak: tanggal("tglKontrak", "Tanggal kontrak"), tglSelesai: tanggal("tglSelesai", "Batas selesai"),
        nilai: uang("nilai", "Nilai kontrak"), urlKontrak: teks("urlKontrak"),
        noBast: teks("noBast"), tglBast: tanggal("tglBast", "Tanggal BAST"), urlBast: teks("urlBast"),
    };
    if (!Number.isInteger(data.rekeningId) || data.rekeningId <= 0) return { error: "Rekening belanja wajib dipilih." };
    if (!data.nama) return { error: "Nama paket wajib diisi." };
    if (!METODE_PENGADAAN.includes(data.metode)) return { error: "Metode pengadaan wajib dipilih." };
    if (salah.length) return { error: salah[0] };
    if ([data.urlKontrak, data.urlBast].some((u) => u && !urlUnggahanValid(u))) return { error: "Berkas tidak valid." };

    const { penyedia, noKontrak, tglKontrak, tglSelesai, nilai, noBast, tglBast } = data;
    const adaKontrak = noKontrak || tglKontrak || tglSelesai || nilai || data.urlKontrak;
    if (adaKontrak && !(penyedia && noKontrak && tglKontrak && tglSelesai && nilai)) {
        return { error: "Lengkapi kontraknya: penyedia, nomor, tanggal, batas selesai, dan nilai. Kosongkan semuanya bila belum berkontrak." };
    }
    if (tglKontrak && tglSelesai && tglSelesai < tglKontrak) return { error: "Batas selesai tidak boleh sebelum tanggal kontrak." };
    if (nilai && data.hps && nilai > data.hps) return { error: "Nilai kontrak tidak boleh melebihi HPS." };
    if (noBast || tglBast || data.urlBast) {
        if (!tglKontrak) return { error: "Isi kontraknya dulu sebelum BAST." };
        if (!noBast || !tglBast) return { error: "Nomor dan tanggal BAST wajib diisi bersama." };
        if (tglBast < tglKontrak) return { error: "Tanggal BAST tidak boleh sebelum tanggal kontrak." };
    }
    return { data };
}

/** Tahap paket hari ini. mendesak = lewat batas selesai atau tinggal 14 hari. */
export function statusPengadaan(p: { tglKontrak: Date | null; tglSelesai: Date | null; tglBast: Date | null }, kini = new Date()) {
    if (p.tglBast) {
        const telat = p.tglSelesai ? Math.round((p.tglBast.getTime() - p.tglSelesai.getTime()) / HARI) : 0;
        return { label: telat > 0 ? `Selesai, terlambat ${telat} hari` : "Selesai", mendesak: false, selesai: true };
    }
    if (!p.tglKontrak || !p.tglSelesai) return { label: "Belum berkontrak", mendesak: false, selesai: false };
    // Hari ini menurut WIB, karena server memakai UTC
    const hariIni = Math.floor((kini.getTime() + 7 * 3_600_000) / HARI);
    const sisa = Math.round(p.tglSelesai.getTime() / HARI) - hariIni;
    const label = sisa < 0 ? `Lewat ${-sisa} hari` : sisa === 0 ? "Jatuh tempo hari ini" : `Sisa ${sisa} hari`;
    return { label, mendesak: sisa <= 14, selesai: false };
}
