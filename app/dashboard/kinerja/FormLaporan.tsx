"use client";

import { useState } from "react";
import { useProses } from "@/lib/useProses";
import { Loader2 } from "lucide-react";
import { BULAN } from "@/lib/rencanaKas";
import { showToast } from "@/lib/swal";
import { simpanLaporan } from "./actions";

interface Props {
    subKegiatanId: number;
    bulanAwal: number;
    bulan: { target: number | null; realisasi: number | null; kendala: string; tindakLanjut: string }[];
    indikator: { id: number; nama: string; satuan: string; target: number; capaian: { bulan: number; nilai: number }[] }[];
}

const INPUT = "mt-1.5 min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm font-normal text-slate-900";
const LABEL = "block text-sm font-semibold text-slate-700";

export default function FormLaporan({ subKegiatanId, bulanAwal, bulan, indikator }: Props) {
    const [pilihan, setPilihan] = useState(bulanAwal);
    const [error, setError] = useState("");
    const [menyimpan, mulaiSimpan] = useProses();
    const isi = bulan[pilihan - 1];

    const simpan = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const ambil = (nama: string) => String(form.get(nama) ?? "");
        setError("");
        mulaiSimpan(async () => {
            try {
                const hasil = await simpanLaporan(subKegiatanId, {
                    bulan: pilihan,
                    realisasiFisik: ambil("realisasiFisik"),
                    kendala: ambil("kendala"),
                    tindakLanjut: ambil("tindakLanjut"),
                    capaian: indikator.map((i) => ({ indikatorId: i.id, nilai: ambil(`capaian-${i.id}`) })),
                });
                if (hasil.error) setError(hasil.error);
                else showToast("success", `Laporan ${BULAN[pilihan - 1]} tersimpan`);
            } catch {
                setError("Koneksi gagal. Coba simpan lagi.");
            }
        });
    };

    return (
        <form onSubmit={simpan} aria-labelledby="judul-laporan" className="space-y-4 rounded-lg bg-white p-5">
            <h2 id="judul-laporan" className="text-base font-semibold text-slate-900">Isi laporan bulanan</h2>
            <label className={`${LABEL} max-w-xs`}>Bulan
                <select value={pilihan} disabled={menyimpan} onChange={(e) => { setPilihan(Number(e.target.value)); setError(""); }} className={INPUT}>
                    {BULAN.map((nama, i) => <option key={nama} value={i + 1}>{nama}</option>)}
                </select>
            </label>
            {/* key: ganti bulan mengisi ulang kolom dengan data bulan itu */}
            <div key={pilihan} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className={LABEL}>Realisasi fisik sampai {BULAN[pilihan - 1]} (%)
                        <input name="realisasiFisik" type="number" inputMode="decimal" min={0} max={100} step="0.01" defaultValue={isi.realisasi ?? ""} className={INPUT} />
                        <span className="mt-1 block text-xs font-normal text-slate-600">{isi.target === null ? "Target bulan ini belum ditetapkan" : `Target ${isi.target.toLocaleString("id-ID")}%`}</span>
                    </label>
                    {indikator.map((i) => (
                        <label key={i.id} className={LABEL}>{i.nama} ({i.satuan})
                            <input name={`capaian-${i.id}`} type="number" inputMode="decimal" min={0} step="0.01" defaultValue={i.capaian.find((c) => c.bulan === pilihan)?.nilai ?? ""} className={INPUT} />
                            <span className="mt-1 block text-xs font-normal text-slate-600">Capaian sampai {BULAN[pilihan - 1]}, target setahun {i.target.toLocaleString("id-ID")}</span>
                        </label>
                    ))}
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className={LABEL}>Kendala (opsional)
                        <textarea name="kendala" maxLength={2000} defaultValue={isi.kendala} className={`${INPUT} min-h-24 py-3`} />
                    </label>
                    <label className={LABEL}>Tindak lanjut (opsional)
                        <textarea name="tindakLanjut" maxLength={2000} defaultValue={isi.tindakLanjut} className={`${INPUT} min-h-24 py-3`} />
                    </label>
                </div>
            </div>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{error}</p>}
            <div className="flex justify-end">
                <button type="submit" disabled={menyimpan} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50 sm:w-auto">
                    {menyimpan && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Simpan laporan
                </button>
            </div>
        </form>
    );
}
