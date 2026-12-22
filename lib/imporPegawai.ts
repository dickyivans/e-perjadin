export interface PegawaiSikat { nip: string; nama: string; jabatan: string; pangkatGol: string; }
export interface JabatanImpor { nama: string; jenis: string; eselon: string | null; }
export type Kolom = "nip" | "nama" | "pangkatGol" | "jabatan";
export interface BarisImpor {
    nip: string;
    /** NIP di SIKAT sekarang; null bila pegawai belum ada */
    nipSikat: string | null;
    nama: string;
    pangkatGol: string;
    jabatan: string;
    /** Data jabatan SIPEDAS dengan ejaan yang akan dipakai SIKAT */
    dataJabatan: JabatanImpor;
    beda: { kolom: Kolom; lama: string; baru: string; pilih: boolean }[];
}

const PANGKAT: Record<string, string> = {
    "I/a": "Juru Muda", "I/b": "Juru Muda Tingkat I", "I/c": "Juru", "I/d": "Juru Tingkat I",
    "II/a": "Pengatur Muda", "II/b": "Pengatur Muda Tingkat I", "II/c": "Pengatur", "II/d": "Pengatur Tingkat I",
    "III/a": "Penata Muda", "III/b": "Penata Muda Tingkat I", "III/c": "Penata", "III/d": "Penata Tingkat I",
    "IV/a": "Pembina", "IV/b": "Pembina Tingkat I", "IV/c": "Pembina Utama Muda", "IV/d": "Pembina Utama Madya", "IV/e": "Pembina Utama",
};
const GELAR = new Set(["SE", "SH", "ST", "SP", "SS", "MM", "ME", "MH", "MT", "MSI"]);
const KATA_KECIL = new Set(["dan", "di", "ke", "dari", "dalam", "untuk", "pada", "atau"]);

const huruf = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const rapikan = (s: string) => s.replace(/\s+/g, " ").trim();
const kapital = (s: string) => s.toLowerCase().replace(/(^|[^a-z'])([a-z])/g, (_, a, b) => a + b.toUpperCase());

/** "PENATA MUDA ( III/a )" menjadi "III/a", "( IX )" menjadi "IX" */
export const golongan = (s: string) => /\b([IVX]+(?:\/[a-e])?)\s*\)?\s*$/.exec(s)?.[1] ?? "";
export const pangkatRapi = (s: string) => {
    const gol = golongan(s);
    return PANGKAT[gol] ? `${PANGKAT[gol]} (${gol})` : gol ? `(Gol.${gol})` : "";
};

/** SIPEDAS menulis nama dengan huruf besar dan tanpa koma sebelum gelar */
export function namaRapi(s: string) {
    const kata = rapikan(s).split(" ");
    const gelar = kata.findIndex((k, i) => i > 0 && (/^[A-Z][A-Za-z]*\.[A-Za-z]/.test(k) || /^S[.,]$/.test(k) || GELAR.has(k.replace(/[.,]/g, "").toUpperCase())));
    if (gelar < 0) return kapital(kata.join(" "));
    return `${kapital(kata.slice(0, gelar).join(" ")).replace(/,$/, "")}, ${kata.slice(gelar).join(" ")}`;
}

export function jabatanRapi(s: string) {
    const teks = rapikan(s);
    if (teks !== teks.toUpperCase()) return teks;
    return teks.split(" ").map((k, i) => (/^[IVX]+$/.test(k) ? k : i > 0 && KATA_KECIL.has(k.toLowerCase()) ? k.toLowerCase() : kapital(k))).join(" ");
}

// shortcut: jenis tidak ada di berkas SIPEDAS, jadi ditebak dari eselon dan jenjang; tambah kolomnya bila SIPEDAS mengekspornya
const jenisJabatan = (nama: string, eselon: string | null) =>
    eselon ? "Jabatan Struktural" : /\b(ahli (pertama|muda|madya|utama)|terampil|mahir|penyelia|pemula)\b/i.test(nama) ? "Jabatan Fungsional" : "Jabatan Pelaksana";

const JUDUL = { nip: "NIP", nama: "Nama", pangkat: "Pangkat / Golru", jabatan: "Jabatan", eselon: "Eselon", unit: "OPD / Unit Kerja" };

/** Mencocokkan isi berkas "Export Data Pegawai" SIPEDAS dengan pegawai satu dinas di SIKAT. */
export function susunImpor(sel: string[][], sikat: PegawaiSikat[]): { error: string } | { unit: string; baris: BarisImpor[]; tidakAda: PegawaiSikat[] } {
    const kepala = sel.findIndex((b) => b.some((s) => rapikan(s) === JUDUL.nip));
    if (kepala < 0) return { error: "Kolom NIP tidak ditemukan. Pakai berkas dari tombol Excel di menu Data Pegawai SIPEDAS." };
    const judul = sel[kepala].map((s) => rapikan(s ?? ""));
    const posisi = Object.fromEntries(Object.entries(JUDUL).map(([k, v]) => [k, judul.indexOf(v)])) as Record<keyof typeof JUDUL, number>;
    const kurang = Object.entries(JUDUL).filter(([k]) => posisi[k as keyof typeof JUDUL] < 0).map(([, v]) => v);
    if (kurang.length) return { error: `Kolom ${kurang.join(", ")} tidak ditemukan di berkas.` };

    const isi = sel.slice(kepala + 1).map((b) => Object.fromEntries(Object.entries(posisi).map(([k, i]) => [k, rapikan(b[i] ?? "")])) as Record<keyof typeof JUDUL, string>).filter((b) => b.nip || b.nama);
    if (!isi.length) return { error: "Berkas tidak berisi pegawai." };
    const unit = [...new Set(isi.map((b) => b.unit))];
    if (unit.length > 1) return { error: `Berkas berisi ${unit.length} unit kerja. Pilih satu OPD di SIPEDAS, klik Filter, lalu unduh lagi.` };
    const salah = isi.find((b) => !/^\d{18}$/.test(b.nip) || !b.nama || !b.jabatan || !golongan(b.pangkat));
    if (salah) return { error: `Data ${salah.nama || salah.nip} tidak lengkap: NIP 18 angka, nama, pangkat, dan jabatan harus terisi.` };
    if (new Set(isi.map((b) => b.nip)).size !== isi.length) return { error: "Ada NIP yang tertulis dua kali di berkas." };

    const menurutNip = new Map(sikat.map((p) => [p.nip, p]));
    const nipBerkas = new Set(isi.map((b) => b.nip));
    const sisa = sikat.filter((p) => !nipBerkas.has(p.nip));
    const baris = isi.map((b): BarisImpor => {
        // NIP salah ketik: nama dan tanggal lahir (8 angka pertama) sama, dan hanya satu orang yang cocok
        const mirip = sisa.filter((p) => huruf(p.nama) === huruf(b.nama) && p.nip.slice(0, 8) === b.nip.slice(0, 8));
        const lama = menurutNip.get(b.nip) ?? (mirip.length === 1 ? mirip[0] : undefined);
        const eselon = /^[IVX]+/.test(b.eselon) ? b.eselon : null;
        const jabatanSama = lama && huruf(lama.jabatan) === huruf(b.jabatan);
        const baru = {
            nip: b.nip,
            // Beda huruf besar, koma, atau singkatan pangkat saja bukan perubahan: ejaan SIKAT dipertahankan
            nama: lama && huruf(lama.nama) === huruf(b.nama) ? lama.nama : namaRapi(b.nama),
            pangkatGol: lama && golongan(lama.pangkatGol) === golongan(b.pangkat) ? lama.pangkatGol : pangkatRapi(b.pangkat),
            jabatan: jabatanSama ? lama.jabatan : jabatanRapi(b.jabatan),
        };
        return {
            ...baru, nipSikat: lama?.nip ?? null,
            dataJabatan: { nama: baru.jabatan, jenis: jenisJabatan(b.jabatan, eselon), eselon },
            beda: lama ? (["nip", "nama", "pangkatGol", "jabatan"] as const).filter((k) => lama[k] !== baru[k])
                // SIPEDAS tidak mencatat penugasan sementara, jadi Plt./Plh./Pj. tidak ditimpa kecuali dipilih
                .map((kolom) => ({ kolom, lama: lama[kolom], baru: baru[kolom], pilih: !(kolom === "jabatan" && /^(plt|plh|pj)\b/i.test(lama.jabatan)) })) : [],
        };
    });
    const terpakai = new Set(baris.map((b) => b.nipSikat));
    return { unit: unit[0], baris, tidakAda: sisa.filter((p) => !terpakai.has(p.nip)) };
}
