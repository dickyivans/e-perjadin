"use client";
import InputRupiah from "@/components/InputRupiah";
import { useEffect, useState } from "react";
import { ChevronDown, Loader2, Plus, Trash2, X } from "lucide-react";
import { totalBarang } from "@/lib/anggaran";
import { jumlahkan } from "@/lib/rencanaKas";
import BarangRekening, { type BarisBarang } from "./BarangRekening";

interface Baris {
    kunci: number;
    id?: number;
    kode: string;
    uraian: string;
    pagu: string;
    barang: BarisBarang[];
    realisasi: number;
}

interface Props {
    sub: { id: number; nama: string; kodeKegiatan: string; tahun: number };
    onClose: () => void;
    onSaved: () => void;
}

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const kelasInput = "w-full px-4 py-2.5 border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-brand-500/20";
let kunciBerikut = 0;
const barisKosong = (): Baris => ({ kunci: kunciBerikut++, kode: "", uraian: "", pagu: "", barang: [], realisasi: 0 });
/** Pagu rekening yang punya rincian barang selalu mengikuti jumlahnya. */
const paguBaris = (b: Baris) => (b.barang.length ? totalBarang(b.barang) : Number(b.pagu) || 0);

export default function ModalRekening({ sub, onClose, onSaved }: Props) {
    const [baris, setBaris] = useState<Baris[] | null>(null);
    const [paguAwal, setPaguAwal] = useState(0);
    const [sudahAda, setSudahAda] = useState(false);
    const [tanpaRekening, setTanpaRekening] = useState(0);
    const [terbuka, setTerbuka] = useState<number | null>(null);
    const [keterangan, setKeterangan] = useState("");
    const [error, setError] = useState("");
    const [menyimpan, setMenyimpan] = useState(false);
    const url = `/api/master/sub-kegiatan/${sub.id}/rekening`;

    useEffect(() => {
        let batal = false;
        fetch(url)
            .then(async (res) => {
                const data = await res.json();
                if (!res.ok) throw new Error(data.error);
                if (batal) return;
                const isi: Baris[] = data.rekening.map((r: Omit<Baris, "kunci" | "pagu"> & { pagu: number }) => ({ ...r, kunci: kunciBerikut++, pagu: r.pagu.toString() }));
                setPaguAwal(jumlahkan(isi.map(paguBaris)));
                setSudahAda(isi.length > 0);
                setTanpaRekening(data.tanpaRekening);
                setBaris(isi.length ? isi : [barisKosong()]);
            })
            .catch((e) => { if (!batal) setError(e.message || "Koneksi gagal. Tutup lalu buka lagi."); });
        return () => { batal = true; };
    }, [url]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    const ubah = (kunci: number, isi: Partial<Baris>) => setBaris((b) => b && b.map((x) => (x.kunci === kunci ? { ...x, ...isi } : x)));
    const total = jumlahkan((baris ?? []).map(paguBaris));
    const adaBarang = !!baris?.some((b) => b.barang.length);
    const perubahan = !!baris?.some((b) => b.barang.some((x) => x.awal));
    const mulaiPerubahan = () => setBaris((s) => s && s.map((b) => ({ ...b, barang: b.barang.filter((x) => Number(x.volume) > 0).map((x) => ({ ...x, awal: { volume: x.volume, harga: x.harga, ppn: x.ppn } })) })));

    const simpan = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!baris) return;
        setMenyimpan(true);
        setError("");
        try {
            const res = await fetch(url, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ rekening: baris.map(({ id, kode, uraian, pagu, barang }) => ({ id, kode, uraian, pagu, barang })), keterangan }),
            });
            const data = await res.json();
            if (res.ok) return onSaved();
            setError(data.error || "Gagal menyimpan rincian DPA");
        } catch {
            setError("Koneksi gagal. Coba simpan lagi.");
        } finally {
            setMenyimpan(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4">
            <form onSubmit={simpan} role="dialog" aria-modal="true" aria-labelledby="judul-rekening" className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-lg">
                <div className="flex items-start justify-between gap-4 border-b p-5">
                    <div className="min-w-0">
                        <h3 id="judul-rekening" className="text-lg font-bold text-slate-900">Rincian DPA {sub.tahun}</h3>
                        <p className="text-sm text-slate-600">{sub.kodeKegiatan} {sub.nama}</p>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Tutup" className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100"><X className="h-5 w-5" /></button>
                </div>

                <div className="space-y-4 overflow-y-auto p-5">
                    {!baris && !error && <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-500" aria-label="Memuat rincian DPA" />}
                    {baris?.map((b) => (
                        <fieldset key={b.kunci} className="grid grid-cols-1 gap-3 border-b border-slate-100 pb-4 md:grid-cols-[1.1fr_1.6fr_1fr_auto] md:items-end">
                            <legend className="sr-only">Rekening {b.kode || "baru"}</legend>
                            <label className="text-xs font-bold text-slate-600">Kode rekening
                                <input required className={`${kelasInput} mt-1.5 font-normal text-slate-900`} placeholder="5.1.02.01.001.00024" value={b.kode} onChange={(e) => ubah(b.kunci, { kode: e.target.value })} />
                            </label>
                            <label className="text-xs font-bold text-slate-600">Uraian
                                <input required className={`${kelasInput} mt-1.5 font-normal text-slate-900`} placeholder="Belanja alat tulis kantor" value={b.uraian} onChange={(e) => ubah(b.kunci, { uraian: e.target.value })} />
                            </label>
                            <label className="text-xs font-bold text-slate-600">Pagu
                                <InputRupiah required readOnly={b.barang.length > 0} className={`${kelasInput} mt-1.5 font-normal text-slate-900 read-only:bg-slate-100`} value={b.barang.length ? paguBaris(b) : b.pagu} onChange={(pagu) => ubah(b.kunci, { pagu })} />
                            </label>
                            <button type="button" onClick={() => setBaris(baris.filter((x) => x.kunci !== b.kunci))} aria-label={`Hapus rekening ${b.kode || "baru"}`} className="inline-flex size-11 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
                            {b.id !== undefined && (
                                <p className="text-xs text-slate-600 md:col-span-4">
                                    Realisasi {rupiah(b.realisasi)}, sisa <span className="font-bold text-slate-900">{rupiah(paguBaris(b) - b.realisasi)}</span>
                                </p>
                            )}
                            <div className="min-w-0 md:col-span-4">
                                <button type="button" aria-expanded={terbuka === b.kunci} onClick={() => setTerbuka(terbuka === b.kunci ? null : b.kunci)} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-slate-100 px-5 text-sm font-bold text-slate-700 hover:bg-slate-200">
                                    <ChevronDown className={`h-4 w-4 ${terbuka === b.kunci ? "rotate-180" : ""}`} aria-hidden="true" /> Rincian barang ({b.barang.length})
                                </button>
                                {terbuka === b.kunci && <BarangRekening barang={b.barang} perubahan={perubahan} onUbah={(barang) => ubah(b.kunci, { barang })} />}
                            </div>
                        </fieldset>
                    ))}
                    {baris && (
                        <button type="button" onClick={() => setBaris([...baris, barisKosong()])} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-200 px-5 text-sm font-bold text-slate-700 hover:bg-slate-50">
                            <Plus className="h-4 w-4" /> Tambah rekening
                        </button>
                    )}
                    {sudahAda && adaBarang && (
                        <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
                            <p><span className="font-bold text-slate-900">Perubahan DPA.</span> {perubahan ? "Kolom Sebelum sudah tercatat. Klik lagi hanya bila ada perubahan berikutnya, karena nilai Sebelum yang lama akan diganti." : "Klik sebelum mengubah volume atau harga, supaya nilai sekarang tersimpan sebagai kolom Sebelum."}</p>
                            <button type="button" onClick={mulaiPerubahan} className="mt-2 min-h-11 rounded-md border border-slate-300 bg-white px-5 font-bold text-slate-700 hover:bg-slate-100">Jadikan nilai sekarang sebagai Sebelum</button>
                        </div>
                    )}
                    {tanpaRekening > 0 && (
                        <p className="text-sm text-slate-700">Realisasi {rupiah(tanpaRekening)} belum punya rekening. Pilih rekeningnya lewat Edit di pengajuan terkait.</p>
                    )}
                    {sudahAda && (
                        <label className="block text-xs font-bold text-slate-600">Alasan perubahan (wajib bila pagu berubah)
                            <input className={`${kelasInput} mt-1.5 font-normal text-slate-900`} placeholder="Contoh: Pergeseran anggaran I" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
                        </label>
                    )}
                </div>

                <div className="flex flex-col gap-3 border-t bg-slate-50 p-5 sm:flex-row sm:items-center">
                    <div className="flex-1 text-sm text-slate-700">
                        <p>Total pagu <span className="font-bold text-slate-900">{rupiah(total)}</span></p>
                        {sudahAda && total !== paguAwal && <p className="text-xs">{total > paguAwal ? "Naik" : "Turun"} {rupiah(Math.abs(total - paguAwal))} dari sebelumnya</p>}
                        {error && <p role="alert" className="mt-1 font-semibold text-red-700">{error}</p>}
                    </div>
                    <button type="button" onClick={onClose} className="min-h-11 rounded-md px-5 text-sm font-bold text-slate-600 hover:bg-slate-200">Batal</button>
                    <button type="submit" disabled={!baris || menyimpan} className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50">
                        {menyimpan ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Menyimpan" /> : "Simpan rincian"}
                    </button>
                </div>
            </form>
        </div>
    );
}
