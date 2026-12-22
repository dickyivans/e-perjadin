import { hargaBaris } from "./anggaran.ts";
import { jumlahkan } from "./rencanaKas.ts";

export interface Barang {
    uraian: string;
    spesifikasi: string;
    satuan: string;
    volume: number;
    harga: number;
    /** Persen, 0 bila tidak kena PPN */
    ppn: number;
    /** Kategori e-katalog, dipisah ">" */
    kategori: string;
    produk: string;
    tautan: string;
    /** Harga satuan tayang tiap penyedia pembanding; 0 = tidak menyediakan */
    hargaTayang: number[];
    /** id barang di rincian DPA, bila dipilih dari sana */
    dpaId?: string;
}

export const SURAT = [
    { kode: "nota", label: "Nota Dinas", bernomor: true },
    { kode: "permohonan", label: "Surat Permohonan", bernomor: true },
    { kode: "spesifikasi", label: "Spesifikasi Teknis", bernomor: false },
    { kode: "ba", label: "BA Pemilihan", bernomor: true },
    { kode: "kertas", label: "Kertas Kerja", bernomor: true },
] as const;
export type KodeSurat = (typeof SURAT)[number]["kode"];

const TEKS = ["program", "kegiatan", "nomorDpa", "sumberDana", "pptkNip", "paNip", "batasWaktu", "lokasi", "pengiriman", "garansi", "fungsi", "kualifikasi", "klarifikasi"] as const;

export type Persiapan = Record<(typeof TEKS)[number], string> & {
    paguPaket: number;
    surat: Record<KodeSurat, { nomor: string; tanggal: string }>;
    barang: Barang[];
    penyedia: string[];
    /** Urutan penyedia yang dipilih, null bila belum */
    terpilih: number | null;
    verifikasi: string[];
    kertasKerja: Record<string, string>;
};

export const JUMLAH_PENYEDIA = 3;
export const KUALIFIKASI = ["UMKK", "Non UMKK"];
export const HASIL_VERIFIKASI = ["Memenuhi", "Tidak Memenuhi", "-"];
export const VERIFIKASI = [
    "KBLI",
    "NPWP",
    "Akta Pendirian Perusahaan beserta perubahannya (apabila terdapat perubahan) dengan pengesahan dari K/L urusan hukum (bagi Pelaku Usaha Badan Usaha)",
    "Tidak sedang dikenakan Sanksi Daftar Hitam",
    "SBU",
    "NIB",
    "SPT tahun terakhir",
    "Laporan Keuangan terakhir",
    "Sertifikat Manajemen Mutu yang masih berlaku yang dikeluarkan oleh Instansi/Badan/Lembaga yang berwenang (untuk kualifikasi usaha besar)",
    "Sertifikat Kepesertaan BPJS Ketenagakerjaan",
    "Bukti Kepemilikan Kantor",
    "Bukti Kepemilikan Workshop/Gudang (untuk klasifikasi usaha menengah dan besar)",
    "Surat Pernyataan Keabsahan/Kebenaran Informasi Produk dan Harga",
    "Pakta Integritas",
    "Surat Pernyataan Komitmen Penyedia",
    "Daftar Item Pekerjaan yang ditawarkan (nama produk, nomor produk, satuan pengukuran, ruang lingkup, dan atau persyaratan kondisi, lokasi layanan, dan harga)",
    "Deskripsi lingkup pekerjaan, spesifikasi material/bahan yang digunakan, metode pelaksanaan pekerjaan (dilengkapi gambar pekerjaan)",
    "Bukti kepemilikan peralatan utama",
    "Ketersediaan Peralatan Lainnya",
    "Bukti memiliki pengalaman minimal 1 proyek sejenis untuk item pekerjaan yang ditawarkan dalam kurun waktu 4 tahun terakhir",
];

const SESUAI = ["Sesuai", "Tidak Sesuai"], SUDAH = ["Sudah", "Belum"], YA = ["Ya", "Tidak"];
interface Butir {
    teks: string;
    /** Kunci jawaban; tanpa kunci berarti hanya dicetak */
    kunci?: string;
    /** Tanpa pilihan berarti isian bebas */
    pilihan?: string[];
    /** Diisi sendiri dari data paket saat dicetak */
    otomatis?: "metode" | "sumberDana" | "nilai" | "waktu" | "jumlahPenyedia";
}
/** Butir kertas kerja menurut format Diskominfo Sanggau. */
export const KERTAS_KERJA: { judul: string; konstruksi?: boolean; butir: Butir[] }[] = [
    {
        judul: "Kertas Kerja Spesifikasi Teknis", butir: [
            { teks: "Memastikan spesifikasi teknis telah dituangkan dengan lengkap sehingga peserta memahami dan mampu menyusun penawaran dengan baik", kunci: "spekLengkap", pilihan: ["Lengkap", "Tidak Lengkap"] },
            { teks: "Kesesuaian spesifikasi dengan kebutuhan", kunci: "spekKebutuhan", pilihan: SESUAI },
            { teks: "Karakteristik, antara lain ukuran, dimensi, bentuk, bahan, warna, komposisi, dst.", kunci: "spekKarakteristik", pilihan: SESUAI },
            { teks: "Kinerja, ketahanan, efisiensi, batas pemakaian, dst.", kunci: "spekKinerja", pilihan: SESUAI },
            { teks: "Standar yang diinginkan: SNI, JIS, ASTM, ISO, dst.", kunci: "spekStandar" },
            { teks: "Validitas: standar yang digunakan sudah tepat dan sesuai (SNI masih berlaku dan masih valid diberlakukan)", kunci: "spekValid", pilihan: SUDAH },
            { teks: "Pengepakan dan cara pengiriman disesuaikan dengan sifat dan/atau jenis barang", kunci: "spekKirim", pilihan: SESUAI },
            { teks: "Mencantumkan macam, jenis, kapasitas, dan jumlah peralatan", kunci: "spekAlat", pilihan: SESUAI },
            { teks: "Hal lain yang relevan dan perlu dilakukan reviu terkait spesifikasi teknis (opsional)", kunci: "spekLain" },
        ],
    },
    {
        judul: "Reviu terhadap pengumpulan referensi harga", butir: [
            { teks: "Memastikan PPK telah mengumpulkan referensi harga yang cukup dan memadai sehingga dapat menjadi dasar penentuan harga", kunci: "hargaCukup", pilihan: SUDAH },
            { teks: "Memastikan harga yang digunakan PPK relevan dengan harga pasar, kontrak sejenis yang pernah dilakukan, atau sumber lainnya", kunci: "hargaRelevan", pilihan: SUDAH },
            { teks: "Hal lain yang relevan dan perlu dilakukan reviu terkait referensi harga (opsional)", kunci: "hargaLain" },
        ],
    },
    {
        judul: "Reviu terhadap Rancangan Kontrak (SP/SSUK/SSKK)", butir: [
            { teks: "Memastikan SPK telah dituangkan secara lengkap dan benar terkait paket pengadaan", kunci: "kontrakPaket", pilihan: ["Sesuai RUP", "Tidak Sesuai RUP"] },
            { teks: "Sumber dana", otomatis: "sumberDana" },
            { teks: "Nilai kontrak termasuk pajak", otomatis: "nilai" },
            { teks: "Jenis kontrak", kunci: "kontrakJenis" },
            { teks: "Waktu pelaksanaan", otomatis: "waktu" },
            { teks: "Memastikan SSUK dan SSKK sudah ada di draf", kunci: "kontrakSsuk", pilihan: SUDAH },
            { teks: "Memastikan jenis kontrak dalam SPK sudah sesuai dengan dokumen persiapan lainnya", kunci: "kontrakSesuai", pilihan: SESUAI },
            { teks: "Hal lain yang relevan dan perlu dilakukan reviu terkait rancangan kontrak (opsional)", kunci: "kontrakLain" },
        ],
    },
    {
        judul: "Reviu terhadap Rencana Metode Pemilihan Penyedia", butir: [
            { teks: "Memastikan PPK telah menentukan metode pemilihan penyedia", otomatis: "metode" },
            { teks: "Negosiasi harga dilakukan terhadap harga satuan produk dengan memperhitungkan kualitas, kuantitas produk, ongkir, biaya instalasi, mobilisasi, SMKK, dan ketersediaan produk", kunci: "metodeNego", pilihan: YA },
            { teks: "Mini kompetisi dilakukan terhadap dua atau lebih penyedia katalog elektronik yang memiliki produk yang sama atau produk dengan spesifikasi sejenis yang dibutuhkan oleh PPK/PP dengan tujuan mendapatkan harga terbaik", kunci: "metodeMini", pilihan: YA },
            { teks: "Competitive catalogue memuat data dan informasi yang ditawarkan oleh penyedia katalog elektronik dalam lingkup pekerjaan konstruksi berupa komponen dasar konstruksi yang kemudian dikompetisikan melalui sistem", kunci: "metodeCompetitive", pilihan: YA },
            { teks: "Hal lain yang relevan dan perlu dilakukan reviu terkait metode pemilihan penyedia (opsional)", kunci: "metodeLain" },
        ],
    },
    {
        judul: "Reviu terhadap Ketersediaan Produk di Katalog Elektronik", butir: [
            { teks: "Memastikan ketersediaan produk di katalog elektronik", kunci: "katalogAda", pilihan: ["Tersedia", "Tidak Tersedia"] },
            { teks: "Memastikan berapa banyak penyedia katalog yang menyediakan produk yang akan dibeli", otomatis: "jumlahPenyedia" },
            { teks: "Hal lain yang relevan dan perlu dilakukan reviu terkait ketersediaan produk di katalog elektronik (opsional)", kunci: "katalogLain" },
        ],
    },
    {
        judul: "Reviu terhadap Perhitungan Perkiraan Anggaran Biaya (khusus pekerjaan konstruksi)", konstruksi: true, butir: [
            { teks: "Memastikan nilai total perkiraan Anggaran Biaya tidak melebihi pagu anggaran" },
            { teks: "Memastikan unsur pembayaran telah sesuai dengan spesifikasi teknis dan lingkup pekerjaan" },
            { teks: "Memastikan nilai total perkiraan Anggaran Biaya telah memperhitungkan kewajiban pajak" },
            { teks: "Memastikan kesesuaian hasil perhitungan harga satuan terhadap kuantitas yang dibutuhkan (apabila harga satuan)" },
            { teks: "Hal lain yang relevan dan perlu dilakukan reviu terkait perhitungan perkiraan anggaran biaya" },
        ],
    },
    {
        judul: "Reviu terhadap Detailed Engineering Design (DED) (khusus pekerjaan konstruksi)", konstruksi: true, butir: [
            { teks: "Memastikan DED telah dituangkan secara lengkap, sehingga memungkinkan bagi peserta untuk memahami dan mampu menyusun penawaran dengan baik" },
            { teks: "Memastikan DED telah menguraikan standar yang digunakan (SNI, JIS, ASTM, ISO, dll.), validitas standar, dan metode pelaksanaan yang logis, realistis, dan dapat dilaksanakan" },
            { teks: "Memastikan kesesuaian antara spesifikasi teknis dan gambar secara rinci, lengkap, dan jelas" },
            { teks: "Hal lain yang relevan dan perlu dilakukan reviu terkait DED" },
        ],
    },
    {
        judul: "Reviu terhadap Rencana Penetapan Uang Muka dan Jaminan Uang Muka (khusus pekerjaan konstruksi)", konstruksi: true, butir: [
            { teks: "Memastikan apakah ada uang muka" },
            { teks: "Memastikan apakah dibutuhkan jaminan uang muka" },
            { teks: "Memastikan nilai uang muka dan/atau jaminan uang muka telah sesuai dengan ketentuan" },
            { teks: "Hal lain yang relevan dan perlu dilakukan terkait dengan penetapan uang muka dan jaminan uang muka" },
        ],
    },
    {
        judul: "Reviu terhadap Rencana Jaminan Pelaksanaan (khusus pekerjaan konstruksi)", konstruksi: true, butir: [
            { teks: "Memastikan apakah diperlukan jaminan pelaksanaan" },
            { teks: "Memastikan apakah nilai jaminan pelaksanaan telah sesuai dengan ketentuan" },
            { teks: "Hal lain yang relevan dan perlu dilakukan terkait dengan rencana jaminan pelaksanaan" },
        ],
    },
    {
        judul: "Reviu terhadap Rencana Jaminan Pemeliharaan/Retensi (khusus pekerjaan konstruksi)", konstruksi: true, butir: [
            { teks: "Memastikan apakah diperlukan jaminan pemeliharaan/retensi" },
            { teks: "Memastikan apakah nilai jaminan pemeliharaan/retensi telah sesuai dengan ketentuan" },
            { teks: "Hal lain yang relevan dan perlu dilakukan terkait dengan rencana jaminan pemeliharaan/retensi" },
        ],
    },
];

const bulatkan = (n: number) => Math.round(n * 100) / 100;

/** Jumlah tiap barang, total HPS, dan total harga tayang tiap penyedia (null bila barangnya tidak lengkap). */
export function hitungPersiapan(p: Pick<Persiapan, "barang" | "penyedia">) {
    const barang = p.barang.map(hargaBaris);
    const penyedia = p.penyedia.map((nama, i) =>
        nama && p.barang.every((b) => b.hargaTayang[i] > 0) ? jumlahkan(p.barang.map((b) => bulatkan(b.volume * b.hargaTayang[i]))) : null);
    const lengkap = penyedia.filter((n) => n !== null);
    return { barang, total: jumlahkan(barang.map((b) => b.jumlah)), penyedia, termurah: lengkap.length ? penyedia.indexOf(Math.min(...lengkap)) : null };
}

const tanggalValid = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso) && !isNaN(Date.parse(iso)) && new Date(iso).toISOString().startsWith(iso);

/** Periksa isian dari form. Hanya rincian barang yang wajib; sisanya boleh menyusul. */
export function periksaPersiapan(input: Persiapan): { error: string; data?: undefined } | { data: Persiapan; error?: undefined } {
    const teks = (v: unknown, maks = 300) => String(v ?? "").trim().slice(0, maks);
    const pilih = (v: unknown, pilihan: string[]) => (pilihan.includes(v as string) ? (v as string) : "");
    const angka = (v: unknown) => bulatkan(Number(v || 0));
    const daftar = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

    const isi = Object.fromEntries(TEKS.map((k) => [k, teks(input?.[k], k === "fungsi" ? 3000 : 300)])) as Record<(typeof TEKS)[number], string>;
    isi.kualifikasi = pilih(isi.kualifikasi, KUALIFIKASI);
    isi.klarifikasi = pilih(isi.klarifikasi, YA);
    const surat = Object.fromEntries(SURAT.map(({ kode }) => [kode, { nomor: teks(input?.surat?.[kode]?.nomor, 100), tanggal: teks(input?.surat?.[kode]?.tanggal) }])) as Persiapan["surat"];
    if ([isi.batasWaktu, ...SURAT.map((s) => surat[s.kode].tanggal)].some((t) => t && !tanggalValid(t))) return { error: "Ada tanggal yang tidak valid." };

    const penyedia = Array.from({ length: JUMLAH_PENYEDIA }, (_, i) => teks(daftar(input?.penyedia)[i]));
    const barang = (daftar(input?.barang) as Partial<Barang>[]).map((b): Barang => ({
        uraian: teks(b?.uraian), spesifikasi: teks(b?.spesifikasi, 1000), satuan: teks(b?.satuan, 50), volume: angka(b?.volume), harga: angka(b?.harga), ppn: angka(b?.ppn),
        kategori: teks(b?.kategori), produk: teks(b?.produk), tautan: teks(b?.tautan, 500),
        hargaTayang: penyedia.map((_, i) => angka(daftar(b?.hargaTayang)[i])),
        ...(b?.dpaId && { dpaId: teks(b.dpaId, 40) }),
    }));
    if (barang.length === 0) return { error: "Isi minimal satu barang atau jasa." };
    if (barang.length > 50) return { error: "Maksimal 50 barang dalam satu paket." };
    for (const [i, b] of barang.entries()) {
        const ke = `Barang ke-${i + 1}`;
        if (!b.uraian || !b.satuan) return { error: `${ke}: uraian dan satuan wajib diisi.` };
        if (!(b.volume > 0 && b.volume < 1e7) || !(b.harga > 0 && b.harga < 1e12)) return { error: `${ke}: volume dan harga harus lebih dari nol.` };
        if (!(b.ppn >= 0 && b.ppn <= 100)) return { error: `${ke}: PPN harus antara 0 dan 100 persen.` };
        if (b.hargaTayang.some((h) => !(h >= 0 && h < 1e12))) return { error: `${ke}: harga tayang tidak valid.` };
        if (b.tautan && !/^https?:\/\/\S+$/i.test(b.tautan)) return { error: `${ke}: tautan harus diawali http:// atau https://.` };
    }

    const { total } = hitungPersiapan({ barang, penyedia });
    const paguPaket = angka(input?.paguPaket);
    if (!(total < 1e13 && paguPaket < 1e13)) return { error: "Jumlah atau pagu paket tidak valid." };
    if (paguPaket < total) return { error: `Jumlah rincian barang (Rp ${total.toLocaleString("id-ID")}) melebihi pagu paket.` };

    const terpilih = penyedia[input?.terpilih as number] ? Number(input.terpilih) : null;
    const jawaban = KERTAS_KERJA.flatMap((k) => k.butir).filter((b) => b.kunci);
    return {
        data: {
            ...isi, paguPaket, surat, barang, penyedia, terpilih,
            verifikasi: VERIFIKASI.map((_, i) => pilih(daftar(input?.verifikasi)[i], HASIL_VERIFIKASI)),
            kertasKerja: Object.fromEntries(jawaban.map((b) => [b.kunci!, b.pilihan ? pilih(input?.kertasKerja?.[b.kunci!], b.pilihan) : teks(input?.kertasKerja?.[b.kunci!])])),
        },
    };
}

/** Semua syarat penyedia sudah dijawab dan tidak ada yang gagal. */
export const verifikasiLolos = (p: Pick<Persiapan, "verifikasi">) => p.verifikasi.every((v) => v === "Memenuhi" || v === "-") && p.verifikasi.includes("Memenuhi");

/** Hal yang perlu dilihat sebelum dokumen dicetak. */
export function catatanPersiapan(p: Persiapan, paket: { kodeRup: string | null }) {
    const { penyedia, termurah } = hitungPersiapan(p);
    const kosong = [
        [paket.kodeRup, "kode RUP"], [p.program, "program"], [p.kegiatan, "kegiatan"], [p.nomorDpa, "nomor DPA"], [p.sumberDana, "sumber dana"], [p.pptkNip, "PPTK"], [p.paNip, "Pengguna Anggaran"],
        [p.batasWaktu, "batas pelaksanaan"], [p.lokasi, "lokasi"], [p.fungsi, "spesifikasi fungsi"], [p.kualifikasi, "kualifikasi penyedia"], [p.klarifikasi, "klarifikasi lapangan"],
        [p.penyedia[p.terpilih ?? -1], "penyedia terpilih"], [p.verifikasi.every(Boolean), "verifikasi penyedia"],
        [KERTAS_KERJA.every((k) => k.butir.every((b) => !b.pilihan || p.kertasKerja[b.kunci!])), "jawaban kertas kerja"],
        ...SURAT.flatMap((s) => [[p.surat[s.kode].tanggal, `tanggal ${s.label}`], [!s.bernomor || p.surat[s.kode].nomor, `nomor ${s.label}`]]),
    ].filter(([isi]) => !isi).map(([, nama]) => nama);
    const { nota, ba, permohonan } = p.surat;
    return [
        kosong.length > 0 && `Belum diisi: ${kosong.join(", ")}.`,
        p.verifikasi.includes("Tidak Memenuhi") && "Penyedia terpilih tidak memenuhi salah satu syarat, jadi namanya tidak dicetak sebagai hasil pemilihan.",
        p.terpilih !== null && penyedia[p.terpilih] === null && "Harga tayang penyedia terpilih belum lengkap.",
        p.terpilih !== null && penyedia[p.terpilih] !== null && penyedia[p.terpilih] !== penyedia[termurah!] && "Penyedia terpilih bukan yang harganya terendah.",
        nota.tanggal && ba.tanggal && ba.tanggal < nota.tanggal && "BA Pemilihan bertanggal sebelum Nota Dinas yang menjadi dasarnya.",
        ba.tanggal && permohonan.tanggal && permohonan.tanggal < ba.tanggal && "Surat Permohonan bertanggal sebelum BA Pemilihan.",
    ].filter((c): c is string => !!c);
}
