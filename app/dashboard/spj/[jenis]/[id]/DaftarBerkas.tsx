"use client";

import { useState } from "react";
import { CircleCheck, CircleDashed, CircleMinus, Loader2, Plus } from "lucide-react";
import type { ItemSpj, JenisSpj } from "@/lib/spj";
import { confirmDestructive, showToast } from "@/lib/swal";
import { usePicuTampil } from "@/lib/useProses";
import { ubahBerkas } from "../../actions";

const TOMBOL = "inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-semibold";
const SEKUNDER = `${TOMBOL} text-slate-700 hover:bg-slate-100 disabled:opacity-50`;

export default function DaftarBerkas({ jenis, id, item }: { jenis: JenisSpj; id: string; item: ItemSpj[] }) {
    const [proses, setProses] = useState("");
    const [namaBaru, setNamaBaru] = useState("");
    const [error, setError] = useState("");
    const picuTampil = usePicuTampil();

    const jalankan = async (nama: string, kerja: () => Promise<{ error?: string }>, pesan: string) => {
        setProses(nama);
        setError("");
        try {
            const hasil = await kerja();
            if (hasil.error) throw new Error(hasil.error);
            showToast("success", pesan);
            return true;
        } catch (e) {
            setError(e instanceof Error && e.message ? e.message : "Koneksi gagal. Coba lagi.");
            return false;
        } finally {
            setProses("");
            picuTampil();
        }
    };

    const unggah = (nama: string, berkas: File) => jalankan(nama, async () => {
        const form = new FormData();
        form.append("file", berkas);
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const data = await res.json();
        return res.ok ? ubahBerkas(jenis, id, nama, { url: data.url }) : { error: data.error };
    }, "Berkas tersimpan");

    const hapus = async (i: ItemSpj) => {
        if (i.url) {
            const jawab = await confirmDestructive("Lepas berkas ini?", `${i.nama} kembali dihitung belum ada.`, "Ya, lepas");
            if (!jawab.isConfirmed) return;
        }
        // Berkas tambahan yang dilepas tetap jadi syarat; hapus sekali lagi untuk membuangnya
        jalankan(i.nama, () => ubahBerkas(jenis, id, i.nama, i.url && i.tambahan ? {} : null), "Perubahan tersimpan");
    };

    const tambah = async (e: React.FormEvent) => {
        e.preventDefault();
        const nama = namaBaru.trim();
        if (item.some((i) => i.nama.toLowerCase() === nama.toLowerCase())) return setError(`${nama} sudah ada di daftar.`);
        if (await jalankan("tambah", () => ubahBerkas(jenis, id, nama, {}), "Berkas ditambahkan ke daftar")) setNamaBaru("");
    };

    return (
        <section aria-labelledby="judul-berkas" className="rounded-lg bg-white p-5">
            <h2 id="judul-berkas" className="text-base font-semibold text-slate-900">{jenis === "pengadaan" ? "Arsip berkas paket" : "Daftar periksa berkas"}</h2>
            <p className="mt-1 text-sm text-slate-600">PDF, JPG, PNG, atau ZIP, maksimal 5 MB. {jenis === "pengadaan" ? "Unggah berkas yang sudah ditandatangani." : "Sesuaikan daftarnya dengan ketentuan bendahara dinas Anda."}</p>
            <ul className="mt-3 divide-y divide-slate-100">
                {item.map((i) => (
                    <li key={i.nama} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                            {i.url ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-700" aria-hidden="true" />
                                : i.tidakPerlu ? <CircleMinus className="mt-0.5 size-5 shrink-0 text-slate-500" aria-hidden="true" />
                                    : <CircleDashed className="mt-0.5 size-5 shrink-0 text-red-700" aria-hidden="true" />}
                            <div className="min-w-0">
                                <p className="break-words text-sm font-semibold text-slate-900">{i.nama}</p>
                                <p className="text-xs text-slate-600">
                                    {i.url ? (i.dariHalamanLain ? `Ada, diunggah lewat ${{ belanja: "form belanja atau kontrak", perjadin: "pengajuan", pengadaan: "form paket ini" }[jenis]}` : "Ada") : i.tidakPerlu ? "Tidak diperlukan" : "Belum ada"}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 pl-8 sm:pl-0">
                            {proses === i.nama && <Loader2 className="size-5 animate-spin text-brand-600" role="status" aria-label="Menyimpan" />}
                            {i.url && <a href={i.url} target="_blank" rel="noopener noreferrer" aria-label={`Lihat ${i.nama}`} className={`${TOMBOL} text-brand-700 hover:bg-brand-50`}>Lihat</a>}
                            {!i.dariHalamanLain && !i.tidakPerlu && (
                                <label className={`${i.url ? SEKUNDER : `${TOMBOL} bg-brand-600 text-white hover:bg-brand-700`} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-600 ${proses ? "pointer-events-none opacity-50" : ""}`}>
                                    {i.url ? "Ganti" : "Unggah"}
                                    <input type="file" disabled={!!proses} aria-label={`${i.url ? "Ganti" : "Unggah"} ${i.nama}`} accept=".pdf,.jpg,.jpeg,.png,.zip" className="sr-only"
                                        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) unggah(i.nama, f); }} />
                                </label>
                            )}
                            {!i.url && !i.tambahan && (
                                <button type="button" disabled={!!proses} className={SEKUNDER}
                                    onClick={() => jalankan(i.nama, () => ubahBerkas(jenis, id, i.nama, i.tidakPerlu ? null : { tidakPerlu: true }), "Perubahan tersimpan")}>
                                    {i.tidakPerlu ? "Jadikan perlu" : "Tidak perlu"}
                                </button>
                            )}
                            {!i.dariHalamanLain && (i.url || i.tambahan) && (
                                <button type="button" disabled={!!proses} onClick={() => hapus(i)} aria-label={`${i.url ? "Lepas" : "Hapus"} ${i.nama}`} className={`${SEKUNDER} hover:text-red-700`}>{i.url ? "Lepas" : "Hapus"}</button>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
            {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{error}</p>}
            <form onSubmit={tambah} className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-end">
                <label className="flex-1 text-sm font-semibold text-slate-700">Berkas lain yang diminta
                    <input required maxLength={100} value={namaBaru} onChange={(e) => setNamaBaru(e.target.value)} placeholder="Contoh: Daftar hadir, undangan, foto kegiatan" className="mt-1.5 min-h-11 w-full rounded-md border border-slate-300 px-4 text-sm font-normal text-slate-900" />
                </label>
                <button type="submit" disabled={!!proses} className={`${TOMBOL} gap-2 border border-slate-300 text-slate-900 hover:bg-slate-50 disabled:opacity-50`}>
                    <Plus className="size-4" aria-hidden="true" /> Tambah ke daftar
                </button>
            </form>
        </section>
    );
}
