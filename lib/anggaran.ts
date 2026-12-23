import { jumlahkan } from "./rencanaKas.ts";

export interface HargaBarang {
    volume: number;
    harga: number;
    /** Persen */
    ppn: number;
}
/** Satu barang di rincian DPA, seperti di DPPA SIPD. */
export interface BarangDpa extends HargaBarang {
    id: string;
    uraian: string;
    spesifikasi: string;
    satuan: string;
    /** Nilai kolom "Sebelum"; hanya ada setelah perubahan DPA dimulai */
    awal?: HargaBarang;
}

/** Harga satu baris termasuk PPN; PPN dibulatkan per baris seperti di SIPD. */
export function hargaBaris({ volume, harga, ppn }: HargaBarang) {
    const pajak = jumlahkan([(volume * harga * ppn) / 100]);
    return { ppn: pajak, jumlah: jumlahkan([volume * harga, pajak]) };
}
export const totalBarang = (barang: HargaBarang[]) => jumlahkan(barang.map((b) => hargaBaris(b).jumlah));

/** Volume tiap barang DPA (per id) yang sudah masuk paket pengadaan. */
export function volumeTerpakai(persiapan: unknown[]) {
    const total = new Map<string, number>();
    for (const p of persiapan as ({ barang?: { dpaId?: string; volume: number }[] } | null)[])
        for (const b of p?.barang ?? []) if (b.dpaId) total.set(b.dpaId, jumlahkan([total.get(b.dpaId) ?? 0, b.volume]));
    return total;
}

export interface BarisRekening {
    id?: number;
    kode: string;
    uraian: string;
    pagu: number;
    barang: BarangDpa[];
}

export const tahunValid = (t: unknown) => Number.isInteger(Number(t)) && Number(t) >= 2020 && Number(t) <= 2100;

/** Pilihan tahun hanya yang punya sub kegiatan. Tanpa permintaan yang cocok: tahun berjalan, lalu tahun berikutnya, lalu yang terakhir. */
export function pilihTahun(diminta: unknown, ada: number[], tahunIni = new Date().getFullYear()) {
    const daftarTahun = [...new Set(ada)].sort((a, b) => a - b);
    const tahun = daftarTahun.find((t) => t === Number(diminta)) ?? daftarTahun.find((t) => t >= tahunIni) ?? daftarTahun.at(-1) ?? tahunIni;
    return { tahun, daftarTahun: daftarTahun.length ? daftarTahun : [tahun] };
}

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

function periksaBarang(kode: string, input: unknown): { error: string } | { barang: BarangDpa[] } {
    if (input != null && !Array.isArray(input)) return { error: `Rincian barang rekening ${kode} tidak valid` };
    const daftar = (input ?? []) as Partial<BarangDpa>[];
    if (daftar.length > 300) return { error: `Rekening ${kode}: maksimal 300 barang` };
    const teks = (v: unknown, maks: number) => String(v ?? "").trim().slice(0, maks);
    const angka = (b?: Partial<HargaBarang>): HargaBarang => ({ volume: jumlahkan([Number(b?.volume || 0)]), harga: jumlahkan([Number(b?.harga || 0)]), ppn: jumlahkan([Number(b?.ppn || 0)]) });
    const valid = (h: HargaBarang) => h.volume >= 0 && h.volume < 1e7 && h.harga >= 0 && h.harga < 1e12 && h.ppn >= 0 && h.ppn <= 100;
    const barang: BarangDpa[] = [];
    for (const [i, b] of daftar.entries()) {
        const ke = `Rekening ${kode}, barang ke-${i + 1}`;
        const isi = { uraian: teks(b?.uraian, 300), spesifikasi: teks(b?.spesifikasi, 1000), satuan: teks(b?.satuan, 50), ...angka(b) };
        const awal = b?.awal ? angka(b.awal) : undefined;
        if (!isi.uraian || !isi.satuan) return { error: `${ke}: uraian dan satuan wajib diisi` };
        if (!valid(isi) || (awal && !valid(awal))) return { error: `${ke}: volume, harga, atau PPN tidak valid` };
        // Volume nol berarti barang dihapus lewat perubahan DPA, jadi nilai sebelumnya tetap terlihat
        if (!awal && !(isi.volume > 0 && isi.harga > 0)) return { error: `${ke}: volume dan harga harus lebih dari nol` };
        const id = b?.id == null ? crypto.randomUUID() : String(b.id);
        if (!/^[\w-]{1,40}$/.test(id) || barang.some((x) => x.id === id)) return { error: `${ke} tidak valid, muat ulang halaman` };
        barang.push({ id, ...isi, ...(awal && { awal }) });
    }
    return { barang };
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
        const rincian = periksaBarang(kode, b?.barang);
        if ("error" in rincian) return rincian;
        const { barang } = rincian;
        const pagu = barang.length ? totalBarang(barang) : b?.pagu === "" || b?.pagu == null ? NaN : Number(b.pagu);
        if (!kode || !uraian) return { error: "Kode rekening dan uraian wajib diisi di setiap baris" };
        if (!Number.isFinite(pagu) || pagu < 0 || pagu >= 1e13) return { error: `Pagu rekening ${kode} tidak valid` };
        if (kodeTerpakai.has(kode)) return { error: `Kode rekening ${kode} diisi lebih dari sekali` };
        kodeTerpakai.add(kode);
        const id = b.id == null ? undefined : Number(b.id);
        if (id !== undefined) {
            if (!Number.isInteger(id) || idTerpakai.has(id)) return { error: `Baris rekening ${kode} tidak valid` };
            idTerpakai.add(id);
        }
        baris.push({ id, kode, uraian, pagu, barang });
    }
    return { baris };
}
