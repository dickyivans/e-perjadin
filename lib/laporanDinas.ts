import { isoValid } from "./pejabat.ts";
import { urlUnggahanValid } from "./belanja.ts";

/** Isi laporan perjalanan dinas; semua teks disimpan apa adanya dan diuraikan saat dicetak. */
export interface LaporanDinas {
    judul: string;
    latarBelakang: string;
    dasar: string;
    maksud: string;
    tujuan: string;
    kegiatan: { tanggal: string; uraian: string }[];
    catatanKegiatan: string;
    /** Bagian tanpa judul dicetak tanpa nomor, misalnya kalimat pengantar */
    hasil: { judul: string; isi: string }[];
    kesimpulan: string;
    tindakLanjut: string;
    penutup: string;
    tempat: string;
    tanggal: string;
    foto: { url: string; keterangan: string }[];
}

export const MAKS_FOTO = 20;
export const TEKS = { judul: "Judul", latarBelakang: "Latar belakang", dasar: "Dasar kegiatan", maksud: "Maksud", tujuan: "Tujuan", catatanKegiatan: "Catatan kegiatan", kesimpulan: "Kesimpulan", tindakLanjut: "Rencana tindak lanjut", penutup: "Penutup", tempat: "Tempat" } as const;

export type Blok =
    | { jenis: "paragraf" | "sub"; teks: string }
    | { jenis: "daftar"; butir: string[] }
    | { jenis: "tabel"; baris: string[][] };

const PENANDA = /^\s*(?:[-•·*]|\d{1,2}[.)]|[a-z][.)])\s+/;

/** Baris biasa = paragraf, "- " atau "1. " = daftar, "# " = subjudul, kolom dipisah tab atau " | " = tabel. */
export function uraiTeks(teks: string): Blok[] {
    const hasil: Blok[] = [];
    let sambung = false; // baris kosong memutus daftar dan tabel
    for (const mentah of teks.split(/\r?\n/)) {
        const baris = mentah.trim();
        if (!baris) { sambung = false; continue; }
        const akhir = sambung ? hasil.at(-1) : undefined;
        if (baris.startsWith("# ")) hasil.push({ jenis: "sub", teks: baris.slice(2).trim() });
        else if (PENANDA.test(baris)) {
            const butir = baris.replace(PENANDA, "");
            if (akhir?.jenis === "daftar") akhir.butir.push(butir);
            else hasil.push({ jenis: "daftar", butir: [butir] });
        } else if (/\t| \| /.test(baris) || (akhir?.jenis === "tabel" && mentah.includes("\t"))) {
            // Tidak di-trim lebih dulu supaya sel kosong di tepi tabel dari Excel tetap terhitung
            const sel = (mentah.includes("\t") ? mentah.split("\t") : baris.split(" | ")).map((s) => s.trim());
            if (akhir?.jenis === "tabel") akhir.baris.push(sel);
            else hasil.push({ jenis: "tabel", baris: [sel] });
        } else hasil.push({ jenis: "paragraf", teks: baris });
        sambung = true;
    }
    return hasil;
}

/** Satu butir per baris; penanda yang ikut tertempel dari Word dibuang. */
export const uraiButir = (teks: string) => teks.split(/\r?\n/).map((b) => b.replace(PENANDA, "").trim()).filter(Boolean);

const iso = (d: Date) => d.toISOString().slice(0, 10);
const panjang = (d: Date, pilihan: Intl.DateTimeFormatOptions) => d.toLocaleDateString("id-ID", { ...pilihan, timeZone: "UTC" });

/** "1 s.d. 3 Desember 2026", dengan bulan dan tahun awal hanya bila berbeda. */
export function rentangTanggal(mulai: Date, selesai: Date): string {
    const akhir = panjang(selesai, { day: "numeric", month: "long", year: "numeric" });
    if (iso(mulai) === iso(selesai)) return akhir;
    const [a, b] = [iso(mulai), iso(selesai)];
    const awal = panjang(mulai, { day: "numeric", ...(a.slice(0, 7) !== b.slice(0, 7) && { month: "long" }), ...(a.slice(0, 4) !== b.slice(0, 4) && { year: "numeric" }) });
    return `${awal} s.d. ${akhir}`;
}

/** Isian awal dari data perjalanan, supaya yang diketik hanya isinya. */
export function laporanAwal(p: { uraianKegiatan: string; asal: string; tujuan: string[]; noSuratTugas: string; tglMulai: Date; tglSelesai: Date }, hariIni: string): LaporanDinas {
    const tujuan = p.tujuan.join(" dan ");
    const kegiatan = [];
    for (let t = Date.parse(iso(p.tglMulai)); t <= Date.parse(iso(p.tglSelesai)) && kegiatan.length < 60; t += 86_400_000)
        kegiatan.push({ tanggal: iso(new Date(t)), uraian: "" });
    if (kegiatan.length > 1) {
        kegiatan[0].uraian = `Perjalanan dari ${p.asal} menuju ${tujuan}.`;
        kegiatan[kegiatan.length - 1].uraian = `Perjalanan kembali dari ${tujuan} menuju ${p.asal}.`;
    }
    return {
        judul: `${p.uraianKegiatan} di ${tujuan} tanggal ${rentangTanggal(p.tglMulai, p.tglSelesai)}`,
        latarBelakang: "", maksud: "", tujuan: "", catatanKegiatan: "", kesimpulan: "", tindakLanjut: "", foto: [],
        dasar: /\d/.test(p.noSuratTugas) ? `Surat Tugas Nomor ${p.noSuratTugas}.` : "",
        kegiatan,
        hasil: [{ judul: "", isi: "" }],
        penutup: "Demikian laporan ini dibuat sebagai pertanggungjawaban atas pelaksanaan tugas.",
        tempat: "Sanggau",
        tanggal: hariIni,
    };
}

/** Bagian yang masih kosong; laporan tetap boleh disimpan sebagai draf. */
export function belumDiisi(l: LaporanDinas): string[] {
    return [
        ...(["latarBelakang", "dasar", "maksud"] as const).filter((k) => !l[k].trim()).map((k) => TEKS[k]),
        ...(l.kegiatan.some((k) => !k.uraian.trim()) ? ["Kegiatan tiap hari"] : []),
        ...(l.hasil.some((h) => h.isi.trim()) ? [] : ["Hasil yang diperoleh"]),
        ...(["kesimpulan", "tindakLanjut", "penutup"] as const).filter((k) => !l[k].trim()).map((k) => TEKS[k]),
        ...(l.foto.length ? [] : ["Dokumentasi"]),
    ];
}

export function periksaLaporan(input: unknown): { data?: LaporanDinas; error?: string } {
    const x = (input ?? {}) as Record<string, unknown>;
    const teks = (v: unknown, maks: number): v is string => typeof v === "string" && v.length <= maks;
    const baris = (v: unknown, maks: number) => (Array.isArray(v) && v.length <= maks && v.every((b) => b && typeof b === "object") ? (v as Record<string, unknown>[]) : null);

    const isi: Record<string, string> = {};
    for (const [k, label] of Object.entries(TEKS)) {
        const v = x[k];
        if (!teks(v, 30_000)) return { error: `${label} terlalu panjang atau tidak valid.` };
        isi[k] = v.trim();
    }
    if (!isi.judul) return { error: "Isi judul laporan." };
    if (!isoValid(x.tanggal)) return { error: "Isi tanggal laporan." };
    const [kegiatan, hasil, foto] = [baris(x.kegiatan, 60), baris(x.hasil, 40), baris(x.foto, MAKS_FOTO)];
    if (!kegiatan?.every((k) => isoValid(k.tanggal) && teks(k.uraian, 30_000))) return { error: "Lengkapi tanggal di setiap kegiatan." };
    if (!hasil?.every((h) => teks(h.judul, 500) && teks(h.isi, 60_000))) return { error: "Hasil yang diperoleh terlalu panjang atau tidak valid." };
    if (!foto?.every((f) => teks(f.url, 1000) && urlUnggahanValid(f.url) && teks(f.keterangan, 500))) return { error: `Foto tidak valid. Paling banyak ${MAKS_FOTO} foto.` };
    return {
        data: {
            ...(isi as unknown as LaporanDinas),
            tanggal: x.tanggal,
            kegiatan: kegiatan.map((k) => ({ tanggal: k.tanggal as string, uraian: (k.uraian as string).trim() })),
            hasil: hasil.map((h) => ({ judul: (h.judul as string).trim(), isi: h.isi as string })),
            foto: foto.map((f) => ({ url: f.url as string, keterangan: (f.keterangan as string).trim() })),
        },
    };
}
