"use client";

import { useState } from "react";
import { useProses } from "@/lib/useProses";
import { ChevronDown, Loader2, Plus, Trash2 } from "lucide-react";
import { BULAN } from "@/lib/rencanaKas";
import { confirmDestructive, showToast } from "@/lib/swal";
import { simpanTarget } from "./actions";

interface Indikator {
    id?: number;
    nama: string;
    satuan: string;
    target: string;
    adaCapaian?: boolean;
}
type Baris = Indikator & { kunci: number };

const INPUT = "mt-1.5 min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm font-normal text-slate-900";
const LABEL = "block min-w-0 text-xs font-semibold text-slate-700";
const beriKunci = (daftar: Indikator[]): Baris[] => daftar.map((i, n) => ({ ...i, kunci: i.id ?? -1 - n }));

export default function FormTarget(props: { subKegiatanId: number; terbuka: boolean; fisik: string[]; indikator: Indikator[] }) {
    // Setelah tersimpan, indikator baru mendapat id; key memuat ulang isian dari server
    return <Isian key={props.indikator.map((i) => i.id).join()} {...props} />;
}

function Isian({ subKegiatanId, terbuka, fisik: fisikAwal, indikator }: { subKegiatanId: number; terbuka: boolean; fisik: string[]; indikator: Indikator[] }) {
    const [buka, setBuka] = useState(terbuka);
    const [fisik, setFisik] = useState(fisikAwal);
    const [baris, setBaris] = useState(() => beriKunci(indikator));
    const [error, setError] = useState("");
    const [menyimpan, mulaiSimpan] = useProses();

    const ubah = (kunci: number, isi: Partial<Indikator>) => setBaris((b) => b.map((x) => (x.kunci === kunci ? { ...x, ...isi } : x)));
    const tambah = () => setBaris((b) => [...b, { kunci: Math.min(0, ...b.map((x) => x.kunci)) - 1, nama: "", satuan: "", target: "" }]);
    const hapus = async (b: Baris) => {
        if (b.adaCapaian && !(await confirmDestructive("Hapus indikator ini?", `Semua capaian ${b.nama} ikut terhapus saat target disimpan.`, "Ya, hapus")).isConfirmed) return;
        setBaris((s) => s.filter((x) => x.kunci !== b.kunci));
    };

    const simpan = (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        mulaiSimpan(async () => {
            try {
                const hasil = await simpanTarget(subKegiatanId, { fisik, indikator: baris.map(({ id, nama, satuan, target }) => ({ id, nama, satuan, target })) });
                if (hasil.error) setError(hasil.error);
                else showToast("success", "Target tersimpan");
            } catch {
                setError("Koneksi gagal. Coba simpan lagi.");
            }
        });
    };

    return (
        <section className="rounded-lg bg-white p-5">
            <h2>
                <button type="button" onClick={() => setBuka(!buka)} aria-expanded={buka} aria-controls="isi-target" className="flex min-h-11 w-full items-center justify-between gap-4 rounded-md text-left text-base font-semibold text-slate-900">
                    Target fisik dan indikator
                    <ChevronDown className={`size-5 shrink-0 text-slate-500 transition-transform ${buka ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
            </h2>
            <form id="isi-target" hidden={!buka} onSubmit={simpan} className="mt-3 space-y-6">
                <fieldset className="min-w-0">
                    <legend className="text-sm font-semibold text-slate-900">Target fisik kumulatif (%)</legend>
                    <p className="mt-1 text-xs text-slate-600">Contoh: Januari 5, Februari 12, sampai Desember 100.</p>
                    <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
                        {BULAN.map((nama, i) => (
                            <label key={nama} className={LABEL}>{nama}
                                <input type="number" inputMode="decimal" min={0} max={100} step="0.01" value={fisik[i]} onChange={(e) => setFisik(fisik.map((v, j) => (j === i ? e.target.value : v)))} className={INPUT} />
                            </label>
                        ))}
                    </div>
                </fieldset>

                <fieldset className="min-w-0">
                    <legend className="text-sm font-semibold text-slate-900">Indikator keluaran</legend>
                    <p className="mt-1 text-xs text-slate-600">Salin dari DPA, beserta satuan dan target setahun.</p>
                    <div className="mt-3 space-y-4">
                        {baris.map((b) => (
                            <div key={b.kunci} className="grid grid-cols-1 gap-3 border-b border-slate-100 pb-4 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
                                <label className={LABEL}>Indikator
                                    <input required value={b.nama} onChange={(e) => ubah(b.kunci, { nama: e.target.value })} placeholder="Jumlah aplikasi yang dikelola" className={INPUT} />
                                </label>
                                <label className={LABEL}>Satuan
                                    <input required value={b.satuan} onChange={(e) => ubah(b.kunci, { satuan: e.target.value })} placeholder="Aplikasi" className={INPUT} />
                                </label>
                                <label className={LABEL}>Target setahun
                                    <input required type="number" inputMode="decimal" min={0.01} step="0.01" value={b.target} onChange={(e) => ubah(b.kunci, { target: e.target.value })} className={INPUT} />
                                </label>
                                <button type="button" onClick={() => hapus(b)} aria-label={`Hapus indikator ${b.nama || "baru"}`} className="inline-flex size-11 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 hover:text-red-700"><Trash2 className="size-4" /></button>
                            </div>
                        ))}
                        <button type="button" onClick={tambah} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                            <Plus className="size-4" aria-hidden="true" /> Tambah indikator
                        </button>
                    </div>
                </fieldset>

                {error && <p role="alert" className="rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{error}</p>}
                <div className="flex justify-end">
                    <button type="submit" disabled={menyimpan} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50 sm:w-auto">
                        {menyimpan && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Simpan target
                    </button>
                </div>
            </form>
        </section>
    );
}
