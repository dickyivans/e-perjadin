import { isoValid } from "./pejabat.ts";

export interface Penilaian {
    nomor: string;
    tanggal: string; // yyyy-mm-dd
    alamat: string;
    /** Skor 1 sampai 3, urut seperti ASPEK */
    skor: number[];
}

export const SKOR = ["Cukup", "Baik", "Sangat Baik"];

/** Aspek, bobot (persen), dan kriteria skor 1 sampai 3, dari lembar penilaian yang dipakai dinas */
export const ASPEK = [
    { nama: "Kualitas dan Kuantitas Pekerjaan", bobot: 30, kriteria: [
        "> 50% hasil pekerjaan memerlukan perbaikan/penggantian agar sesuai dengan ketentuan dalam kontrak.",
        "≤ 50% hasil pekerjaan memerlukan perbaikan/penggantian agar sesuai dengan ketentuan dalam kontrak.",
        "100% hasil pekerjaan sesuai dengan ketentuan dalam kontrak.",
    ] },
    { nama: "Biaya", bobot: 20, kriteria: [
        "a. Tidak menginformasikan sejak awal atas kondisi/kejadian yang berpotensi menambah biaya; dan b. Mengajukan perubahan kontrak yang akan berdampak pada penambahan total biaya tanpa alasan yang memadai sehingga ditolak oleh PPK.",
        "Melakukan salah satu kondisi pada kriteria Cukup.",
        "Telah melakukan pengendalian biaya dengan baik dengan menginformasikan sejak awal atas kondisi yang berpotensi menambah biaya dan perubahan kontrak yang diajukan sudah didasari dengan alasan yang dapat dipertanggungjawabkan, sehingga penambahan biaya dapat diantisipasi.",
    ] },
    { nama: "Waktu", bobot: 30, kriteria: [
        "Penyelesaian pekerjaan terlambat melebihi 50 (lima puluh) hari kalender dari waktu yang ditetapkan dalam kontrak karena kesalahan Penyedia.",
        "Penyelesaian pekerjaan terlambat sampai dengan 50 (lima puluh) hari kalender dari waktu yang ditetapkan dalam kontrak karena kesalahan Penyedia.",
        "Penyelesaian pekerjaan sesuai dengan waktu yang ditetapkan dalam kontrak atau lebih cepat sesuai dengan kebutuhan PPK.",
    ] },
    { nama: "Layanan", bobot: 20, kriteria: [
        "a. Penyedia lambat memberi tanggapan positif atas permintaan PPK; dan b. Penyedia sulit diajak berdiskusi dalam penyelesaian pelaksanaan pekerjaan.",
        "a. Merespon permintaan dengan penyelesaian sesuai dengan yang diminta; atau b. Penyedia mudah dihubungi dan berdiskusi dalam penyelesaian pelaksanaan pekerjaan.",
        "a. Merespon permintaan dengan penyelesaian sesuai dengan yang diminta; dan b. Penyedia mudah dihubungi dan berdiskusi dalam penyelesaian pelaksanaan pekerjaan.",
    ] },
];

/** Nilai tiap aspek (bobot x skor) dan totalnya. Dijumlah dalam persen supaya tidak ada galat pecahan. */
export function hitungPenilaian(skor: number[]) {
    const persen = ASPEK.map((a, i) => a.bobot * skor[i]);
    const total = persen.reduce((a, b) => a + b, 0);
    return { nilai: persen.map((x) => x / 100), total: total / 100, predikat: SKOR[total < 200 ? 0 : total < 300 ? 1 : 2] };
}

export function periksaPenilaian(input: Penilaian): { error: string; data?: undefined } | { data: Penilaian; error?: undefined } {
    const teks = (v: unknown) => String(v ?? "").trim().slice(0, 300);
    const skor = ASPEK.map((_, i) => Number(input?.skor?.[i]));
    if (skor.some((s) => ![1, 2, 3].includes(s))) return { error: "Pilih skor untuk semua aspek." };
    const tanggal = teks(input.tanggal);
    if (tanggal && !isoValid(tanggal)) return { error: "Tanggal tidak valid." };
    return { data: { nomor: teks(input.nomor), tanggal, alamat: teks(input.alamat), skor } };
}
