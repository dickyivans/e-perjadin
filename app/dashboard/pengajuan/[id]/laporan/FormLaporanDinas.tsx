"use client";

import { useEffect, useState } from "react";
import { ImagePlus, Loader2, Plus, Printer, Trash2 } from "lucide-react";
import { belumDiisi, MAKS_FOTO, type LaporanDinas } from "@/lib/laporanDinas";
import { showToast } from "@/lib/swal";
import { unggahBerkas } from "@/lib/unggah";
import { simpanLaporanDinas } from "./actions";
import LembarLaporan from "./LembarLaporan";

const DASAR = "mt-1.5 w-full border border-slate-300 bg-white px-4 text-sm font-normal text-slate-900 placeholder:text-slate-500 focus:border-brand-600";
const INPUT = `${DASAR} min-h-11 rounded-md`;
const AREA = `${DASAR} field-sizing-content min-h-24 rounded-lg py-3 leading-relaxed`;
const LABEL = "block text-sm font-semibold text-slate-700";
const KET = "mt-1 block text-xs font-normal text-slate-600";
const TAMBAH = "inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const HAPUS = "inline-flex size-11 shrink-0 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 hover:text-red-700";
const PER_BARIS = "Satu butir per baris. Huruf urutnya muncul otomatis.";

/** Foto ponsel diperkecil dulu: batas unggah 5 MB dan laporan tidak perlu resolusi penuh. */
async function perkecil(berkas: File): Promise<File> {
    const gambar = await createImageBitmap(berkas).catch(() => { throw new Error(`${berkas.name} tidak bisa dibaca. Pakai foto JPG atau PNG.`); });
    const skala = Math.min(1, 1600 / Math.max(gambar.width, gambar.height));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(gambar.width * skala);
    kanvas.height = Math.round(gambar.height * skala);
    const ctx = kanvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // latar PNG transparan
    ctx.fillRect(0, 0, kanvas.width, kanvas.height);
    ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    gambar.close();
    const blob = await new Promise<Blob | null>((ok) => kanvas.toBlob(ok, "image/jpeg", 0.82));
    if (!blob) throw new Error(`${berkas.name} gagal diproses.`);
    return new File([blob], "dokumentasi.jpg", { type: "image/jpeg" });
}

type Props = { id: string; tersimpan: boolean; awal: LaporanDinas } & Omit<Parameters<typeof LembarLaporan>[0], "isi">;

export default function FormLaporanDinas({ id, tersimpan, awal, dinas, pelaksana }: Props) {
    const [isi, setIsi] = useState(awal);
    const [simpanan, setSimpanan] = useState(tersimpan ? awal : null);
    const [proses, setProses] = useState(false);
    const [mengunggah, setMengunggah] = useState(false);
    const [error, setError] = useState("");
    const berubah = isi !== simpanan;
    const diketik = isi !== awal && berubah;
    const kosong = belumDiisi(isi);

    useEffect(() => {
        if (!diketik) return;
        const tahan = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", tahan);
        return () => window.removeEventListener("beforeunload", tahan);
    }, [diketik]);

    const ubah = (x: Partial<LaporanDinas>) => setIsi((s) => ({ ...s, ...x }));
    const teks = (nama: "judul" | "latarBelakang" | "dasar" | "maksud" | "tujuan" | "catatanKegiatan" | "kesimpulan" | "tindakLanjut" | "penutup" | "tempat" | "tanggal") => ({
        value: isi[nama], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => ubah({ [nama]: e.target.value }),
    });
    const ganti = <T,>(daftar: T[], i: number, x: Partial<T>) => daftar.map((v, k) => (k === i ? { ...v, ...x } : v));
    const buang = <T,>(daftar: T[], i: number) => daftar.filter((_, k) => k !== i);

    const simpan = async (e: React.FormEvent) => {
        e.preventDefault();
        setProses(true);
        setError("");
        const hasil = await simpanLaporanDinas(id, isi).catch(() => ({ error: "Koneksi gagal. Coba simpan lagi." }));
        if (hasil.error) setError(hasil.error);
        else {
            setSimpanan(isi);
            showToast("success", "Laporan tersimpan");
        }
        setProses(false);
    };

    const tambahFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const berkas = [...(e.target.files ?? [])];
        e.target.value = "";
        setError("");
        if (berkas.length + isi.foto.length > MAKS_FOTO) return setError(`Paling banyak ${MAKS_FOTO} foto.`);
        setMengunggah(true);
        try {
            for (const b of berkas) {
                const url = await unggahBerkas(await perkecil(b));
                setIsi((s) => ({ ...s, foto: [...s.foto, { url, keterangan: "" }] }));
            }
        } catch (err) {
            setError(err instanceof Error && err.message ? err.message : "Foto gagal diunggah. Coba lagi.");
        }
        setMengunggah(false);
    };

    return (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2 print:block">
            <form onSubmit={simpan} className="min-w-0 space-y-4 print:hidden">
                <section className="space-y-4 rounded-lg bg-white p-5">
                    <h2 className="text-base font-semibold text-slate-900">Judul dan pendahuluan</h2>
                    <label className={LABEL}>Laporan tentang<textarea required {...teks("judul")} className={AREA} /></label>
                    <label className={LABEL}>Latar belakang<textarea {...teks("latarBelakang")} placeholder="Alasan kegiatan ini dilaksanakan" className={AREA} /></label>
                    <label className={LABEL}>Dasar kegiatan<textarea {...teks("dasar")} placeholder="Keputusan, surat tugas, atau undangan beserta nomor dan tanggalnya" className={AREA} /><span className={KET}>{PER_BARIS}</span></label>
                    <label className={LABEL}>Maksud<textarea {...teks("maksud")} placeholder="Kegiatan ini dimaksudkan untuk ..." className={AREA} /></label>
                    <label className={LABEL}>Tujuan (opsional)<textarea {...teks("tujuan")} className={AREA} /><span className={KET}>Satu butir per baris.</span></label>
                </section>

                <section className="space-y-4 rounded-lg bg-white p-5">
                    <h2 className="text-base font-semibold text-slate-900">Kegiatan yang dilaksanakan</h2>
                    {isi.kegiatan.map((k, i) => (
                        <fieldset key={i} className="border-b border-slate-100 pb-4">
                            <legend className="sr-only">Hari ke-{i + 1}</legend>
                            <div className="flex items-end gap-2">
                                <label className={`${LABEL} w-52`}>Tanggal<input type="date" required value={k.tanggal} onChange={(e) => ubah({ kegiatan: ganti(isi.kegiatan, i, { tanggal: e.target.value }) })} className={INPUT} /></label>
                                <button type="button" onClick={() => ubah({ kegiatan: buang(isi.kegiatan, i) })} aria-label={`Hapus hari ke-${i + 1}`} className={HAPUS}><Trash2 className="size-4" aria-hidden="true" /></button>
                            </div>
                            <label className={`${LABEL} mt-3`}>Uraian kegiatan<textarea value={k.uraian} onChange={(e) => ubah({ kegiatan: ganti(isi.kegiatan, i, { uraian: e.target.value }) })} className={AREA} /></label>
                        </fieldset>
                    ))}
                    <button type="button" onClick={() => ubah({ kegiatan: [...isi.kegiatan, { tanggal: isi.kegiatan.at(-1)?.tanggal ?? "", uraian: "" }] })} className={TAMBAH}><Plus className="size-4" aria-hidden="true" /> Tambah hari</button>
                    <label className={LABEL}>Catatan (opsional)<textarea {...teks("catatanKegiatan")} placeholder="Misalnya susunan rombongan" className={AREA} /></label>
                </section>

                <section className="space-y-4 rounded-lg bg-white p-5">
                    <div>
                        <h2 className="text-base font-semibold text-slate-900">Hasil yang diperoleh</h2>
                        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-600">
                            <li>Awali baris dengan <code>- </code> untuk membuat daftar.</li>
                            <li>Awali baris dengan <code># </code> untuk membuat subjudul.</li>
                            <li>Tabel dari Word atau Excel bisa langsung ditempel. Baris pertamanya menjadi judul kolom.</li>
                        </ul>
                    </div>
                    {isi.hasil.map((h, i) => (
                        <fieldset key={i} className="border-b border-slate-100 pb-4">
                            <legend className="sr-only">Bagian {i + 1}</legend>
                            <div className="flex items-end gap-2">
                                <label className={`${LABEL} min-w-0 flex-1`}>Judul bagian (opsional)<input value={h.judul} maxLength={500} onChange={(e) => ubah({ hasil: ganti(isi.hasil, i, { judul: e.target.value }) })} className={INPUT} /></label>
                                <button type="button" onClick={() => ubah({ hasil: buang(isi.hasil, i) })} aria-label={`Hapus bagian ${h.judul || i + 1}`} className={HAPUS}><Trash2 className="size-4" aria-hidden="true" /></button>
                            </div>
                            <label className={`${LABEL} mt-3`}>Isi<textarea value={h.isi} onChange={(e) => ubah({ hasil: ganti(isi.hasil, i, { isi: e.target.value }) })} className={`${AREA} min-h-36`} /></label>
                        </fieldset>
                    ))}
                    <button type="button" onClick={() => ubah({ hasil: [...isi.hasil, { judul: "", isi: "" }] })} className={TAMBAH}><Plus className="size-4" aria-hidden="true" /> Tambah bagian</button>
                </section>

                <section className="space-y-4 rounded-lg bg-white p-5">
                    <h2 className="text-base font-semibold text-slate-900">Kesimpulan dan penutup</h2>
                    <label className={LABEL}>Kesimpulan<textarea {...teks("kesimpulan")} className={AREA} /><span className={KET}>{PER_BARIS}</span></label>
                    <label className={LABEL}>Rencana tindak lanjut<textarea {...teks("tindakLanjut")} className={AREA} /><span className={KET}>{PER_BARIS}</span></label>
                    <label className={LABEL}>Penutup<textarea {...teks("penutup")} className={AREA} /></label>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className={LABEL}>Dibuat di<input {...teks("tempat")} className={INPUT} /></label>
                        <label className={LABEL}>Tanggal laporan<input type="date" required {...teks("tanggal")} className={INPUT} /></label>
                    </div>
                </section>

                <section className="space-y-4 rounded-lg bg-white p-5">
                    <div>
                        <h2 className="text-base font-semibold text-slate-900">Dokumentasi</h2>
                        <p className="text-sm text-slate-600">Foto JPG atau PNG, paling banyak {MAKS_FOTO}. Foto bisa dibuka siapa pun yang punya tautannya.</p>
                    </div>
                    {isi.foto.map((f, i) => (
                        <div key={f.url} className="flex items-end gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau kecil dari foto yang sudah diperkecil */}
                            <img src={f.url} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
                            <label className={`${LABEL} min-w-0 flex-1`}>Keterangan foto {i + 1}<input value={f.keterangan} maxLength={500} onChange={(e) => ubah({ foto: ganti(isi.foto, i, { keterangan: e.target.value }) })} className={INPUT} /></label>
                            <button type="button" onClick={() => ubah({ foto: buang(isi.foto, i) })} aria-label={`Hapus foto ${i + 1}`} className={HAPUS}><Trash2 className="size-4" aria-hidden="true" /></button>
                        </div>
                    ))}
                    <label className={`${TAMBAH} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-600`}>
                        {mengunggah ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />} {mengunggah ? "Mengunggah foto" : "Tambah foto"}
                        <input type="file" multiple accept="image/jpeg,image/png" disabled={mengunggah} onChange={tambahFoto} className="sr-only" />
                    </label>
                </section>

                <div className="sticky bottom-4 z-10 space-y-3 rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-lg">
                    {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
                    <div className="flex flex-wrap items-center gap-3">
                        <p className="min-w-32 flex-1 text-sm text-slate-700">{berubah ? "Simpan dulu sebelum mencetak." : kosong.length ? `Belum diisi: ${kosong.join(", ")}.` : "Semua bagian terisi."}</p>
                        <button type="button" onClick={() => window.print()} disabled={berubah} className={TAMBAH}><Printer className="size-4" aria-hidden="true" /> Cetak PDF</button>
                        <button type="submit" disabled={proses || mengunggah || !berubah} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                            {proses && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Simpan
                        </button>
                    </div>
                </div>
            </form>

            <div className="min-w-0 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:overflow-y-auto print:static print:max-h-none print:overflow-visible">
                <h2 className="mb-2 text-base font-semibold text-slate-900 xl:sr-only print:hidden">Pratinjau</h2>
                <LembarLaporan isi={isi} dinas={dinas} pelaksana={pelaksana} />
            </div>
        </div>
    );
}
