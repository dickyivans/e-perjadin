"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { ASPEK, hitungPenilaian, SKOR, type Penilaian } from "@/lib/penilaian";
import { simpanPenilaian } from "../../actions";

const INPUT = "mt-1.5 min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm font-normal text-slate-900 focus:border-brand-600";
const LABEL = "block text-sm font-semibold text-slate-700";

export default function FormPenilaian({ id, awal, petunjukWaktu }: { id: string; awal: Penilaian; petunjukWaktu: string }) {
    const [isi, setIsi] = useState(awal);
    const [proses, setProses] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        if (window.location.hash === "#lembar") document.getElementById("lembar")?.scrollIntoView();
    }, []);
    const hasil = isi.skor.every(Boolean) ? hitungPenilaian(isi.skor) : null;
    const kolom = (nama: "nomor" | "tanggal" | "alamat") => ({
        value: isi[nama], className: INPUT, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setIsi((s) => ({ ...s, [nama]: e.target.value })),
    });

    const simpan = async (e: React.FormEvent) => {
        e.preventDefault();
        setProses(true);
        const hasil = await simpanPenilaian(id, isi).catch(() => ({ error: "Koneksi gagal. Coba simpan lagi." }));
        if (!hasil.error) {
            // Muat ulang penuh: pembaruan di tempat kadang tertahan, sehingga lembar dengan nilai lama bisa tercetak
            window.location.hash = "lembar";
            return window.location.reload();
        }
        setError(hasil.error);
        setProses(false);
    };

    return (
        <form onSubmit={simpan} className="space-y-4 rounded-lg bg-white p-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[1fr_12rem_2fr]">
                <label className={LABEL}>Nomor surat<input {...kolom("nomor")} maxLength={300} /></label>
                <label className={LABEL}>Tanggal<input type="date" {...kolom("tanggal")} /></label>
                <label className={`${LABEL} md:col-span-2 xl:col-span-1`}>Alamat perusahaan<input {...kolom("alamat")} maxLength={300} /></label>
            </div>
            <div className="grid gap-4 xl:grid-cols-2 xl:gap-x-8">
            {ASPEK.map((a, i) => (
                <fieldset key={a.nama} className="border-t border-slate-200 pt-4">
                    <legend className="float-left mb-2 w-full text-sm font-semibold text-slate-900">{a.nama} <span className="font-normal text-slate-600">(bobot {a.bobot}%)</span></legend>
                    {a.nama === "Waktu" && petunjukWaktu && <p className="clear-both mb-2 text-sm text-slate-600">{petunjukWaktu}</p>}
                    <div className="clear-both space-y-1">
                        {a.kriteria.map((k, n) => (
                            <label key={k} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg p-3 text-sm text-slate-700 hover:bg-slate-50 has-checked:bg-brand-50">
                                <input type="radio" name={`aspek-${i}`} required checked={isi.skor[i] === n + 1} onChange={() => setIsi((s) => ({ ...s, skor: s.skor.map((x, j) => (j === i ? n + 1 : x)) }))} className="mt-0.5 size-4 shrink-0 accent-brand-600" />
                                <span><strong className="text-slate-900">{SKOR[n]} ({n + 1}).</strong> {k}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>
            ))}
            </div>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{error}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <p aria-live="polite" className="text-sm text-slate-700">{hasil ? <>Nilai kinerja <strong className="text-slate-900">{hasil.total.toLocaleString("id-ID", { minimumFractionDigits: 2 })} ({hasil.predikat})</strong></> : "Pilih skor untuk semua aspek."}</p>
                <button type="submit" disabled={proses} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                    {proses && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Simpan
                </button>
            </div>
        </form>
    );
}
