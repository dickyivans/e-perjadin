"use client";

import { createContext, useContext, useState } from "react";

interface Baris { nama: string; kode: string; pagu: number; pakai: number }
interface Bidang extends Baris { id: number; sub: Baris[] }

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
const persen = (pakai: number, pagu: number) => (pagu > 0 ? (pakai / pagu) * 100 : 0);

const Pilihan = createContext<[number | undefined, (id: number) => void]>([undefined, () => {}]);

/** Bidang yang dipilih di TabelBidang, dibaca juga oleh KartuSub yang letaknya terpisah di halaman. */
export function BidangTerpilih({ awal, children }: { awal?: number; children: React.ReactNode }) {
    return <Pilihan value={useState(awal)}>{children}</Pilihan>;
}

export function TabelBidang({ bidang }: { bidang: Bidang[] }) {
    const [id, setId] = useContext(Pilihan);
    return <TabelRealisasi kolom="Bidang" baris={bidang} pilihan={{ aktif: bidang.findIndex((b) => b.id === id), pilih: (i) => setId(bidang[i].id) }} />;
}

export function KartuSub({ bidang, tahun }: { bidang: Bidang[]; tahun: number }) {
    const [id] = useContext(Pilihan);
    const dipilih = bidang.find((b) => b.id === id);
    return (
        <section aria-labelledby="judul-per-sub" className="rounded-lg bg-white p-5">
            <h2 id="judul-per-sub" className="text-sm font-semibold text-slate-900">Realisasi per sub kegiatan</h2>
            <p aria-live="polite" className="mb-3 text-sm text-slate-600">{dipilih ? dipilih.nama : "Pilih bidang di tabel Realisasi per bidang."}</p>
            {dipilih && (dipilih.sub.length > 0 ? <TabelRealisasi kolom="Sub kegiatan" baris={dipilih.sub} /> : (
                <p className="py-10 text-center text-sm text-slate-600">Belum ada sub kegiatan tahun {tahun} di bidang ini.</p>
            ))}
        </section>
    );
}

export function TabelRealisasi({ kolom, baris, pilihan }: { kolom: string; baris: Baris[]; pilihan?: { aktif: number; pilih: (i: number) => void } }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-slate-100 text-xs text-slate-700">
                    <tr>
                        <th scope="col" className="rounded-l-sm py-2.5 pl-5 pr-3 font-semibold">{kolom}</th>
                        <th scope="col" className="px-3 py-2.5 font-semibold">Serapan</th>
                        <th scope="col" className="px-3 py-2.5 text-right font-semibold">Pagu</th>
                        <th scope="col" className="px-3 py-2.5 text-right font-semibold">Realisasi</th>
                        <th scope="col" className="rounded-r-sm py-2.5 pl-3 pr-5 text-right font-semibold">Sisa</th>
                    </tr>
                </thead>
                <tbody className={pilihan ? "" : "divide-y divide-slate-100"}>
                    {baris.map((b, i) => {
                        const pct = persen(b.pakai, b.pagu);
                        const aktif = pilihan?.aktif === i;
                        return (
                            <tr key={b.nama + b.kode} onClick={pilihan && (() => pilihan.pilih(i))} className={pilihan && `cursor-pointer [&>td]:transition-colors [&>td:first-child]:rounded-l-md [&>td:last-child]:rounded-r-md ${aktif ? "[&>td]:bg-brand-50" : "hover:[&>td]:bg-slate-50"}`}>
                                <td className="py-3 pl-5 pr-3">
                                    {pilihan
                                        ? <button type="button" aria-pressed={aktif} className={`rounded-sm text-left font-semibold ${aktif ? "text-brand-800" : "text-slate-900"}`}>{b.nama}</button>
                                        : <p className="font-semibold text-slate-900">{b.nama}</p>}
                                    <p className="text-xs text-slate-600">{b.kode}</p>
                                </td>
                                <td className="px-3 py-3">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2 w-20 overflow-hidden rounded-sm bg-slate-200" aria-hidden="true">
                                            <span className="block h-full bg-brand-600" style={{ width: `${Math.min(pct, 100)}%` }} />
                                        </span>
                                        <span className="text-xs font-semibold text-slate-900">{pct.toFixed(1)}%</span>
                                    </div>
                                </td>
                                <td className="whitespace-nowrap px-3 py-3 text-right text-slate-700">{rupiah(b.pagu)}</td>
                                <td className="whitespace-nowrap px-3 py-3 text-right text-slate-700">{rupiah(b.pakai)}</td>
                                <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right font-semibold text-slate-900">{rupiah(b.pagu - b.pakai)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
