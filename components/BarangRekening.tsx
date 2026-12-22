"use client";

import InputRupiah from "@/components/InputRupiah";
import { Plus, Trash2 } from "lucide-react";
import { hargaBaris, totalBarang, type BarangDpa } from "@/lib/anggaran";

/** Barang baru belum punya id; server yang memberikannya. */
export type BarisBarang = Omit<BarangDpa, "id"> & { id?: string };

const INPUT = "mt-1 min-h-11 w-full rounded-md border border-slate-200 bg-white px-4 text-sm font-normal text-slate-900 outline-none focus:ring-2 focus:ring-brand-500/20";
const LABEL = "min-w-0 text-xs font-bold text-slate-600";
const NOL = { volume: 0, harga: 0, ppn: 0 };
const angka = (n: number) => n.toLocaleString("id-ID");
// Angka disimpan sebagai teks selama diketik; server yang mengubah dan memeriksanya
const ketik = (e: React.ChangeEvent<HTMLInputElement>) => e.target.value as unknown as number;

interface Props {
    barang: BarisBarang[];
    /** Perubahan DPA sedang berjalan, jadi barang baru tercatat nol di kolom Sebelum */
    perubahan: boolean;
    onUbah: (barang: BarisBarang[]) => void;
}

export default function BarangRekening({ barang, perubahan, onUbah }: Props) {
    const ubah = (i: number, isi: Partial<BarisBarang>) => onUbah(barang.map((b, k) => (k === i ? { ...b, ...isi } : b)));
    // Barang yang ada di DPA sebelum perubahan tidak dibuang, tetapi volumenya dijadikan nol
    const hapus = (i: number) => (Number(barang[i].awal?.volume) > 0 ? ubah(i, { volume: 0 }) : onUbah(barang.filter((_, k) => k !== i)));

    return (
        <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-4">
            {barang.length === 0 && <p className="text-sm text-slate-600">Belum ada barang. Setelah diisi, pagu rekening mengikuti jumlahnya.</p>}
            {barang.map((b, i) => {
                const jumlah = hargaBaris(b).jumlah;
                const sebelum = b.awal && hargaBaris(b.awal).jumlah;
                return (
                    <fieldset key={b.id ?? `baru-${i}`} className="border-b border-slate-200 pb-3">
                        <legend className="sr-only">Barang {i + 1}</legend>
                        <div className="grid grid-cols-2 gap-3 md:grid-cols-[1.5fr_1.5fr_.8fr_.9fr_1.1fr_.7fr]">
                            <label className={`${LABEL} col-span-2 md:col-span-1`}>Uraian<input value={b.uraian} onChange={(e) => ubah(i, { uraian: e.target.value })} placeholder="Binder Clip" className={INPUT} /></label>
                            <label className={`${LABEL} col-span-2 md:col-span-1`}>Spesifikasi<input value={b.spesifikasi} onChange={(e) => ubah(i, { spesifikasi: e.target.value })} placeholder="No. 107" className={INPUT} /></label>
                            <label className={LABEL}>Volume<input type="number" inputMode="decimal" step="any" value={b.volume} onChange={(e) => ubah(i, { volume: ketik(e) })} className={INPUT} /></label>
                            <label className={LABEL}>Satuan<input value={b.satuan} onChange={(e) => ubah(i, { satuan: e.target.value })} placeholder="Kotak" className={INPUT} /></label>
                            <label className={LABEL}>Harga<InputRupiah value={b.harga} onChange={(v) => ubah(i, { harga: v as unknown as number })} className={INPUT} /></label>
                            <label className={LABEL}>PPN (%)<input type="number" inputMode="decimal" step="any" value={b.ppn} onChange={(e) => ubah(i, { ppn: ketik(e) })} className={INPUT} /></label>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-3 text-sm text-slate-700">
                            <div>
                                <p>Jumlah <span className="font-bold text-slate-900">Rp {angka(jumlah)}</span></p>
                                {b.awal && sebelum !== undefined && (
                                    <p className="text-xs">
                                        Sebelum: {angka(Number(b.awal.volume))} {b.satuan} x Rp {angka(Number(b.awal.harga))}, jumlah Rp {angka(sebelum)}
                                        {jumlah !== sebelum && ` (${jumlah > sebelum ? "bertambah" : "berkurang"} Rp ${angka(Math.round(Math.abs(jumlah - sebelum) * 100) / 100)})`}
                                    </p>
                                )}
                            </div>
                            <button type="button" onClick={() => hapus(i)} aria-label={`Hapus barang ${b.uraian || i + 1}`} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-slate-700 hover:bg-slate-200 hover:text-red-700"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                        </div>
                    </fieldset>
                );
            })}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="button" onClick={() => onUbah([...barang, { uraian: "", spesifikasi: "", satuan: "", ...NOL, ...(perubahan && { awal: NOL }) }])} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 hover:bg-slate-100">
                    <Plus className="h-4 w-4" aria-hidden="true" /> Tambah barang
                </button>
                {barang.length > 0 && <p className="text-sm text-slate-700">Jumlah rekening <span className="font-bold text-slate-900">Rp {angka(totalBarang(barang))}</span></p>}
            </div>
        </div>
    );
}
