"use client";

import InputRupiah from "@/components/InputRupiah";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { METODE, type BelanjaInput } from "@/lib/belanja";
import { unggahBerkas } from "@/lib/unggah";
import { confirmDestructive, showToast } from "@/lib/swal";
import { hapusBelanja, simpanBelanja } from "./actions";

interface Props {
    id?: string;
    awal: BelanjaInput;
    daftarSub: { id: number; nama: string; kodeKegiatan: string; tahun: number; bidangId: number; rekening: { id: number; kode: string; uraian: string; sisa: number; kontrak: { id: string; nama: string; noKontrak: string; penyedia: string; sisa: number }[] }[] }[];
    daftarPegawai: { nip: string; nama: string }[];
}

const INPUT = "mt-1.5 min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm font-normal text-slate-900 focus:border-brand-600";
const LABEL = "block text-sm font-semibold text-slate-700";
const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export default function FormBelanja({ id, awal, daftarSub, daftarPegawai }: Props) {
    const router = useRouter();
    const [isi, setIsi] = useState(awal);
    const [subId, setSubId] = useState(() =>
        (daftarSub.find((s) => s.rekening.some((r) => r.id.toString() === awal.rekeningId)) ?? (daftarSub.length === 1 ? daftarSub[0] : undefined))?.id.toString() ?? "");
    const [berkas, setBerkas] = useState<File | null>(null);
    const [proses, setProses] = useState(false);
    const [error, setError] = useState("");

    const sub = daftarSub.find((s) => s.id.toString() === subId);
    const rekening = sub?.rekening.find((r) => r.id.toString() === isi.rekeningId);
    const jumlah = Number(isi.jumlah) || 0;
    const lebih = rekening ? jumlah - rekening.sisa : 0;
    const kontrak = rekening?.kontrak.find((k) => k.id === isi.pengadaanId);
    const lebihKontrak = kontrak ? jumlah - kontrak.sisa : 0;

    const kolom = (nama: keyof BelanjaInput) => ({
        name: nama,
        value: isi[nama],
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setIsi((x) => ({ ...x, [nama]: e.target.value })),
    });

    const nominal = (nama: "jumlah" | "ppn" | "pph") => (nilai: string) => setIsi((x) => ({ ...x, [nama]: nilai }));

    const selesai = (pesan: string, tahun?: number) => {
        showToast("success", pesan);
        router.push(`/dashboard/belanja?bidang=${sub?.bidangId}&tahun=${tahun}`);
        router.refresh();
    };

    const simpan = async (e: React.FormEvent) => {
        e.preventDefault();
        setProses(true);
        setError("");
        try {
            let urlBukti = isi.urlBukti;
            if (berkas) {
                urlBukti = await unggahBerkas(berkas);
                // Bila penyimpanan gagal, percobaan berikutnya tidak mengunggah ulang
                setIsi((x) => ({ ...x, urlBukti }));
                setBerkas(null);
            }
            const hasil = await simpanBelanja(id ?? null, { ...isi, urlBukti });
            if (!hasil.error) return selesai(id ? "Belanja diperbarui" : "Belanja tercatat", hasil.tahun);
            setError(hasil.error);
        } catch (err) {
            setError(err instanceof Error && err.message ? err.message : "Koneksi gagal. Coba simpan lagi.");
        }
        setProses(false);
    };

    const hapus = async () => {
        if (!id) return;
        const jawab = await confirmDestructive("Hapus belanja ini?", `${rupiah(Number(awal.jumlah))} dikembalikan ke sisa rekening. Data belanja tidak bisa dipulihkan.`, "Ya, hapus");
        if (!jawab.isConfirmed) return;
        setProses(true);
        const hasil = await hapusBelanja(id).catch(() => ({ error: "Koneksi gagal. Coba lagi.", tahun: undefined }));
        if (!hasil.error) return selesai("Belanja dihapus", hasil.tahun);
        setError(hasil.error);
        setProses(false);
    };

    return (
        <form onSubmit={simpan} className="@container space-y-4">
            <section className="space-y-4 rounded-lg bg-white p-5">
                <h2 className="text-base font-semibold text-slate-900">Beban anggaran</h2>
                <div className="grid gap-4 @4xl:grid-cols-2">
                <label className={LABEL}>Sub kegiatan
                    <select required value={subId} onChange={(e) => { setSubId(e.target.value); setIsi((x) => ({ ...x, rekeningId: "", pengadaanId: "" })); }} className={INPUT}>
                        <option value="">Pilih sub kegiatan</option>
                        {daftarSub.map((s) => <option key={s.id} value={s.id}>{s.tahun}: {s.kodeKegiatan} {s.nama}</option>)}
                    </select>
                </label>
                <label className={LABEL}>Rekening belanja
                    <select required disabled={!sub} {...kolom("rekeningId")} onChange={(e) => setIsi((x) => ({ ...x, rekeningId: e.target.value, pengadaanId: "" }))} className={INPUT}>
                        <option value="">Pilih rekening</option>
                        {sub?.rekening.map((r) => <option key={r.id} value={r.id}>{r.kode} {r.uraian}</option>)}
                    </select>
                </label>
                </div>
                {rekening && (
                    <p className="rounded-lg bg-brand-50 px-5 py-3 text-sm text-brand-800">
                        Sisa rekening <span className="text-lg font-bold">{rupiah(rekening.sisa)}</span>
                        {kontrak && <>, sisa kontrak <span className="text-lg font-bold">{rupiah(kontrak.sisa)}</span></>}
                    </p>
                )}
                {rekening && rekening.kontrak.length > 0 && (
                    <label className={LABEL}>Pembayaran kontrak (opsional)
                        <select {...kolom("pengadaanId")} onChange={(e) => {
                            const dipilih = rekening.kontrak.find((k) => k.id === e.target.value);
                            setIsi((x) => ({ ...x, pengadaanId: e.target.value, penerima: x.penerima || (dipilih?.penyedia ?? "") }));
                        }} className={INPUT}>
                            <option value="">Bukan pembayaran kontrak</option>
                            {rekening.kontrak.map((k) => <option key={k.id} value={k.id}>{k.noKontrak} {k.nama}</option>)}
                        </select>
                    </label>
                )}
            </section>

            <div className="grid items-start gap-4 @4xl:grid-cols-2 @[110rem]:grid-cols-3">
            <section className="space-y-4 rounded-lg bg-white p-5">
                <h2 className="text-base font-semibold text-slate-900">Rincian belanja</h2>
                <label className={LABEL}>Uraian
                    <textarea required {...kolom("uraian")} placeholder="Contoh: Pembelian kertas HVS dan tinta printer" className={`${INPUT} min-h-24 py-3`} />
                </label>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className={LABEL}>Penerima atau penyedia
                        <input required {...kolom("penerima")} placeholder="Nama toko, CV, atau orang" className={INPUT} />
                    </label>
                    <label className={LABEL}>Tanggal
                        <input required type="date" min={sub && `${sub.tahun}-01-01`} max={sub && `${sub.tahun}-12-31`} {...kolom("tanggal")} className={INPUT} />
                    </label>
                    <label className={LABEL}>Cara pembayaran
                        <select required {...kolom("metode")} className={INPUT}>
                            {Object.entries(METODE).map(([kode, nama]) => <option key={kode} value={kode}>{kode} ({nama})</option>)}
                        </select>
                    </label>
                    <label className={LABEL}>Nomor bukti (opsional)
                        <input {...kolom("noBukti")} className={INPUT} />
                    </label>
                </div>
            </section>

            <div className="grid gap-4 @[110rem]:contents">
            <section className="space-y-4 rounded-lg bg-white p-5">
                <h2 className="text-base font-semibold text-slate-900">Nilai dan pajak</h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className={`${LABEL} md:col-span-2`}>Jumlah termasuk pajak
                        <InputRupiah required min={1} {...kolom("jumlah")} onChange={nominal("jumlah")} aria-describedby="cek-sisa" className={INPUT} />
                    </label>
                    <label className={LABEL}>PPN dipungut
                        <InputRupiah {...kolom("ppn")} onChange={nominal("ppn")} className={INPUT} />
                    </label>
                    <label className={LABEL}>PPh dipotong
                        <InputRupiah {...kolom("pph")} onChange={nominal("pph")} className={INPUT} />
                    </label>
                </div>
                <div id="cek-sisa" aria-live="polite" className="text-sm text-slate-700">
                    {lebih > 0
                        ? <p className="font-semibold text-red-700">Melebihi sisa rekening sebesar {rupiah(lebih)}.</p>
                        : lebihKontrak > 0
                            ? <p className="font-semibold text-red-700">Melebihi sisa kontrak sebesar {rupiah(lebihKontrak)}.</p>
                            : <p>Diterima penyedia <span className="font-bold text-slate-900">{rupiah(jumlah - (Number(isi.ppn) || 0) - (Number(isi.pph) || 0))}</span></p>}
                </div>
            </section>

            <section className="space-y-4 rounded-lg bg-white p-5">
                <h2 className="text-base font-semibold text-slate-900">Kelengkapan</h2>
                <label className={LABEL}>PPTK di kuitansi (opsional)
                    <select {...kolom("pptkNip")} className={INPUT}>
                        <option value="">Belum dipilih</option>
                        {daftarPegawai.map((p) => <option key={p.nip} value={p.nip}>{p.nama}</option>)}
                    </select>
                </label>
                <label className={LABEL}>Bukti belanja (opsional, PDF/JPG/PNG/ZIP, maksimal 5 MB)
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png,.zip" onChange={(e) => setBerkas(e.target.files?.[0] ?? null)} className="mt-1.5 block w-full text-sm font-normal text-slate-700 file:mr-4 file:min-h-11 file:rounded-full file:border-0 file:bg-slate-100 file:px-5 file:font-semibold file:text-slate-900" />
                </label>
                {isi.urlBukti && !berkas && (
                    <p className="flex flex-wrap items-center gap-4 text-sm">
                        <a href={isi.urlBukti} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">Lihat bukti tersimpan</a>
                        <button type="button" onClick={() => setIsi((x) => ({ ...x, urlBukti: "" }))} className="min-h-11 px-2 font-semibold text-slate-700 hover:text-red-700">Lepas bukti</button>
                    </p>
                )}
            </section>
            </div>
            </div>

            {error && <p role="alert" className="rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{error}</p>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                {id && (
                    <button type="button" onClick={hapus} disabled={proses} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 sm:mr-auto">
                        <Trash2 className="size-4" aria-hidden="true" /> Hapus belanja
                    </button>
                )}
                <button type="submit" disabled={proses || lebih > 0 || lebihKontrak > 0} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                    {proses && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} {id ? "Simpan perubahan" : "Simpan belanja"}
                </button>
            </div>
        </form>
    );
}
