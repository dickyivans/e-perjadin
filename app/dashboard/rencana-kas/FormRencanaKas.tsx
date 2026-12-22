"use client";

import InputRupiah from "@/components/InputRupiah";
import { useState } from "react";
import { useProses } from "@/lib/useProses";
import { Loader2 } from "lucide-react";
import { bagiRata, BULAN, jumlahkan } from "@/lib/rencanaKas";
import { showToast } from "@/lib/swal";
import { simpanRencanaKas } from "./actions";

interface Rekening {
    id: number;
    kode: string;
    uraian: string;
    pagu: number;
    rencana: number[];
    realisasi: number[];
}

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const keIsian = (nilai: number[]) => nilai.map((n) => (n ? n.toString() : ""));
const angka = (isian: string[]) => isian.map((v) => Number(v) || 0);

export default function FormRencanaKas({ subKegiatanId, rekening }: { subKegiatanId: number; rekening: Rekening[] }) {
    const [isian, setIsian] = useState<Record<number, string[]>>(() => Object.fromEntries(rekening.map((r) => [r.id, keIsian(r.rencana)])));
    const [error, setError] = useState("");
    const [menyimpan, mulaiSimpan] = useProses();

    const ubah = (id: number, nilai: string[]) => setIsian((s) => ({ ...s, [id]: nilai }));

    const perBulan = BULAN.map((nama, i) => ({
        nama,
        rencana: jumlahkan(rekening.map((r) => Number(isian[r.id][i]) || 0)),
        realisasi: jumlahkan(rekening.map((r) => r.realisasi[i])),
    }));
    const total = { rencana: jumlahkan(perBulan.map((b) => b.rencana)), realisasi: jumlahkan(perBulan.map((b) => b.realisasi)) };
    const pagu = jumlahkan(rekening.map((r) => r.pagu));

    const simpan = (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        mulaiSimpan(async () => {
            try {
                const hasil = await simpanRencanaKas(subKegiatanId, rekening.map((r) => ({ rekeningId: r.id, bulan: isian[r.id] })));
                if (hasil.error) setError(hasil.error);
                else showToast("success", "Rencana kas tersimpan");
            } catch {
                setError("Koneksi gagal. Coba simpan lagi.");
            }
        });
    };

    return (
        <form onSubmit={simpan} className="space-y-4">
            <section aria-labelledby="judul-bulanan" className="rounded-lg bg-white p-5">
                <h2 id="judul-bulanan" className="mb-3 text-base font-semibold text-slate-900">Rencana dan realisasi per bulan</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs tabular-nums sm:text-sm">
                        <thead className="bg-slate-100 text-xs text-slate-700">
                            <tr>
                                <th scope="col" className="px-2 py-2.5 text-left font-semibold sm:px-3">Bulan</th>
                                <th scope="col" className="px-2 py-2.5 font-semibold sm:px-3">Rencana</th>
                                <th scope="col" className="px-2 py-2.5 font-semibold sm:px-3">Realisasi</th>
                                <th scope="col" className="hidden px-3 py-2.5 font-semibold sm:table-cell">Rencana dikurangi realisasi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {perBulan.map((b) => (
                                <tr key={b.nama}>
                                    <th scope="row" className="px-2 py-2.5 text-left font-semibold text-slate-900 sm:px-3">{b.nama}</th>
                                    <td className="whitespace-nowrap px-2 py-2.5 sm:px-3">{rupiah(b.rencana)}</td>
                                    <td className="whitespace-nowrap px-2 py-2.5 sm:px-3">
                                        {rupiah(b.realisasi)}
                                        {total.rencana > 0 && b.realisasi > b.rencana && <span className="block text-xs font-semibold text-red-700">Di atas rencana</span>}
                                    </td>
                                    <td className="hidden whitespace-nowrap px-3 py-2.5 sm:table-cell">{rupiah(jumlahkan([b.rencana, -b.realisasi]))}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="border-t-2 border-slate-200 font-bold text-slate-900">
                            <tr>
                                <th scope="row" className="px-2 py-3 text-left sm:px-3">Setahun</th>
                                <td className="whitespace-nowrap px-2 py-3 sm:px-3">{rupiah(total.rencana)}</td>
                                <td className="whitespace-nowrap px-2 py-3 sm:px-3">{rupiah(total.realisasi)}</td>
                                <td className="hidden whitespace-nowrap px-3 py-3 sm:table-cell">{rupiah(jumlahkan([total.rencana, -total.realisasi]))}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </section>

            {rekening.map((r) => {
                const sisa = jumlahkan([r.pagu, ...angka(isian[r.id]).map((n) => -n)]);
                return (
                    <fieldset key={r.id} className="min-w-0 rounded-lg bg-white p-5">
                        <legend className="sr-only">Rencana {r.uraian}</legend>
                        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                                <h2 className="text-base font-semibold text-slate-900">{r.uraian}</h2>
                                <p className="text-xs text-slate-600">{r.kode}</p>
                                <p className="mt-1 text-sm text-slate-700">
                                    Pagu {rupiah(r.pagu)},{" "}
                                    <span className={`font-semibold ${sisa < 0 ? "text-red-700" : "text-slate-900"}`}>
                                        {sisa < 0 ? `kelebihan ${rupiah(-sisa)}` : sisa > 0 ? `belum direncanakan ${rupiah(sisa)}` : "sudah direncanakan semua"}
                                    </span>
                                </p>
                            </div>
                            <button type="button" onClick={() => ubah(r.id, keIsian(bagiRata(r.pagu)))} className="min-h-11 shrink-0 rounded-md border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                                Bagi rata 12 bulan
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                            {BULAN.map((nama, i) => (
                                <label key={nama} className="min-w-0 text-xs font-semibold text-slate-700">
                                    {nama}
                                    <InputRupiah
                                        placeholder="Rp 0"
                                        value={isian[r.id][i]}
                                        onChange={(nilai) => ubah(r.id, isian[r.id].map((v, j) => (j === i ? nilai : v)))}
                                        className="mt-1.5 min-h-11 w-full rounded-md border border-slate-300 px-4 text-sm font-normal tabular-nums text-slate-900"
                                    />
                                    <span className="mt-1 block font-normal text-slate-600">Realisasi {r.realisasi[i].toLocaleString("id-ID")}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                );
            })}

            <div className="sticky bottom-4 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-lg sm:flex-row sm:items-center">
                <div className="flex-1 text-sm text-slate-700">
                    <p>Direncanakan <span className="font-bold text-slate-900">{rupiah(total.rencana)}</span> dari pagu {rupiah(pagu)}</p>
                    {error && <p role="alert" className="mt-1 font-semibold text-red-700">{error}</p>}
                </div>
                <button type="submit" disabled={menyimpan} className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                    {menyimpan ? <Loader2 className="size-4 animate-spin" aria-label="Menyimpan" /> : "Simpan rencana"}
                </button>
            </div>
        </form>
    );
}
