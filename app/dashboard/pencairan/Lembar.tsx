"use client";

import { useState } from "react";
import type { KelompokBayar } from "@/lib/pencairan";
import { jumlahkan } from "@/lib/rencanaKas";
import TombolCetak from "../laporan/TombolCetak";

const rupiah = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

/** Yang tidak dicentang tidak ikut dicetak dan dijumlah, karena pencairan bisa beberapa kali dalam sebulan. */
export default function Lembar({ judul, bulan, kepala, kelompok }: { judul: string; bulan: string; kepala: [string, string][]; kelompok: KelompokBayar[] }) {
    const [lepas, setLepas] = useState<string[]>([]);
    const tampil = kelompok.filter((k) => !lepas.includes(k.id));
    const total = jumlahkan(tampil.flatMap((k) => k.baris.map((b) => b.jumlah)));

    if (kelompok.length === 0) return (
        <div className="rounded-lg bg-white px-6 py-16 text-center text-sm text-slate-600">
            <p className="font-semibold text-slate-900">Belum ada pengeluaran di bulan ini</p>
            <p className="mt-1">Perjalanan dinas muncul setelah laporan biayanya dikirim, di bulan berangkatnya.</p>
        </div>
    );

    return (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(20rem,1fr)_minmax(0,60rem)] print:block">
            <fieldset className="min-w-0 rounded-lg bg-white p-5 print:hidden">
                <legend className="float-left w-full text-base font-semibold text-slate-900">Yang diajukan sekarang</legend>
                <p className="clear-both text-sm text-slate-600">Lepas centang yang sudah pernah dicairkan.</p>
                <ul className="mt-2 divide-y divide-slate-100">
                    {kelompok.map((k) => (
                        <li key={k.id}>
                            <label className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-sm text-slate-900">
                                <input type="checkbox" checked={!lepas.includes(k.id)} onChange={(e) => setLepas((s) => (e.target.checked ? s.filter((x) => x !== k.id) : [...s, k.id]))} className="size-4 shrink-0 accent-brand-600" />
                                <span className="min-w-0 flex-1 break-words">{k.label}</span>
                                <span className="whitespace-nowrap font-semibold tabular-nums">Rp {rupiah(jumlahkan(k.baris.map((b) => b.jumlah)))}</span>
                            </label>
                        </li>
                    ))}
                </ul>
                <div className="mt-3 flex justify-end">{tampil.length > 0 && <TombolCetak />}</div>
            </fieldset>
            {tampil.length > 0 && (
                <article aria-label="Lembar rekap" className="min-w-0 overflow-x-auto rounded-lg bg-white p-5 font-[Calibri,Carlito,Arial,sans-serif] text-[10pt] leading-snug text-black lg:p-12 print:overflow-visible print:rounded-none print:p-0">
                    <div className="min-w-[40rem] px-px print:min-w-0">
                        <h2 className="text-center font-bold">{judul}</h2>
                        <p className="mb-5 text-center font-bold">Bulan : {bulan}</p>
                        <dl className="mb-1 grid grid-cols-[11rem_1fr]">
                            {kepala.map(([label, isi]) => <div key={label} className="contents"><dt>{label}</dt><dd>: {isi || "........................"}</dd></div>)}
                        </dl>
                        <table className="w-full border-collapse [&_td]:border [&_td]:border-black [&_td]:px-1.5 [&_td]:py-0.5 [&_th]:border [&_th]:border-black [&_th]:px-1.5 [&_th]:py-1">
                            <thead><tr><th className="w-[13%]">Tanggal</th><th>Kode Rekening</th><th className="w-[38%]">Uraian</th><th>Pengeluaran (Rp.)</th></tr></thead>
                            {tampil.map((k) => (
                                <tbody key={k.id}>
                                    {k.baris.map((b, i) => (
                                        <tr key={i} className="break-inside-avoid">
                                            {i === 0 && <td rowSpan={k.baris.length} className="text-center">{k.tanggal}</td>}
                                            <td className="whitespace-nowrap">{k.kode}</td>
                                            <td>{b.uraian.map((u, n) => <span key={n} className="block break-words">{u}</span>)}</td>
                                            <td className="whitespace-nowrap text-center font-bold">{rupiah(b.jumlah)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            ))}
                            <tbody><tr className="break-inside-avoid font-bold"><td /><td /><td className="text-center">JUMLAH</td><td className="text-center">{rupiah(total)}</td></tr></tbody>
                        </table>
                    </div>
                </article>
            )}
        </div>
    );
}
