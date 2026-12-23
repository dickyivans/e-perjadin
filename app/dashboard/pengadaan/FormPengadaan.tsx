"use client";

import InputRupiah from "@/components/InputRupiah";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { METODE_PENGADAAN, type PengadaanInput } from "@/lib/pengadaan";
import { confirmDestructive, showToast } from "@/lib/swal";
import { unggahBerkas } from "@/lib/unggah";
import { hapusPengadaan, simpanPengadaan } from "./actions";

interface Props {
    id?: string;
    awal: PengadaanInput;
    daftarSub: { id: number; nama: string; kodeKegiatan: string; tahun: number; rekening: { id: number; kode: string; uraian: string }[] }[];
}
type KolomBerkas = "urlKontrak" | "urlBast";

const INPUT = "mt-1.5 min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm font-normal text-slate-900 focus:border-brand-600";
const LABEL = "block text-sm font-semibold text-slate-700";

export default function FormPengadaan({ id, awal, daftarSub }: Props) {
    const router = useRouter();
    const [isi, setIsi] = useState(awal);
    const [berkas, setBerkas] = useState<Partial<Record<KolomBerkas, File>>>({});
    const [proses, setProses] = useState(false);
    const [error, setError] = useState("");

    const kolom = (nama: keyof PengadaanInput) => ({
        name: nama,
        value: isi[nama],
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setIsi((x) => ({ ...x, [nama]: e.target.value })),
    });

    const nominal = (nama: "hps" | "nilai") => (nilai: string) => setIsi((x) => ({ ...x, [nama]: nilai }));

    const selesai = (pesan: string, { tahun, sub }: { tahun?: number; sub?: number }) => {
        showToast("success", pesan);
        router.push(`/dashboard/pengadaan?tahun=${tahun}&sub=${sub}`);
        router.refresh();
    };

    const simpan = async (e: React.FormEvent) => {
        e.preventDefault();
        setProses(true);
        setError("");
        try {
            const data = { ...isi };
            for (const nama of ["urlKontrak", "urlBast"] as const) {
                const file = berkas[nama];
                if (!file) continue;
                const url = await unggahBerkas(file);
                data[nama] = url;
                // Bila penyimpanan gagal, percobaan berikutnya tidak mengunggah ulang
                setIsi((x) => ({ ...x, [nama]: url }));
                setBerkas((b) => ({ ...b, [nama]: undefined }));
            }
            const hasil = await simpanPengadaan(id ?? null, data);
            if (!hasil.error) return selesai(id ? "Paket diperbarui" : "Paket tersimpan", hasil);
            setError(hasil.error);
        } catch (err) {
            setError(err instanceof Error && err.message ? err.message : "Koneksi gagal. Coba simpan lagi.");
        }
        setProses(false);
    };

    const hapus = async () => {
        if (!id) return;
        const jawab = await confirmDestructive("Hapus paket ini?", `${awal.nama} beserta data kontraknya tidak bisa dipulihkan.`, "Ya, hapus");
        if (!jawab.isConfirmed) return;
        setProses(true);
        const hasil = await hapusPengadaan(id).catch(() => ({ error: "Koneksi gagal. Coba lagi.", tahun: undefined, sub: undefined }));
        if (!hasil.error) return selesai("Paket dihapus", hasil);
        setError(hasil.error);
        setProses(false);
    };

    const inputBerkas = (nama: KolomBerkas, label: string) => (
        <div>
            <label className={LABEL}>{label} (opsional, PDF/JPG/PNG/ZIP, maksimal 5 MB)
                <input type="file" accept=".pdf,.jpg,.jpeg,.png,.zip" onChange={(e) => { const file = e.target.files?.[0]; setBerkas((b) => ({ ...b, [nama]: file })); }} className="mt-1.5 block w-full text-sm font-normal text-slate-700 file:mr-4 file:min-h-11 file:rounded-full file:border-0 file:bg-slate-100 file:px-5 file:font-semibold file:text-slate-900" />
            </label>
            {isi[nama] && !berkas[nama] && (
                <p className="mt-2 flex flex-wrap items-center gap-4 text-sm">
                    <a href={isi[nama]} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">Lihat berkas tersimpan</a>
                    <button type="button" onClick={() => setIsi((x) => ({ ...x, [nama]: "" }))} className="min-h-11 px-2 font-semibold text-slate-700 hover:text-red-700">Lepas berkas</button>
                </p>
            )}
        </div>
    );

    return (
        <form onSubmit={simpan} className="@container space-y-4">
            <section className="space-y-4 rounded-lg bg-white p-5">
                <h2 className="text-base font-semibold text-slate-900">Paket</h2>
                <div className="grid gap-4 @4xl:grid-cols-2">
                <label className={LABEL}>Nama paket
                    <input required {...kolom("nama")} placeholder="Contoh: Pengadaan printer kantor" className={INPUT} />
                </label>
                <label className={LABEL}>Rekening belanja
                    <select required {...kolom("rekeningId")} className={INPUT}>
                        <option value="">Pilih rekening</option>
                        {daftarSub.map((s) => (
                            <optgroup key={s.id} label={`${s.tahun}: ${s.kodeKegiatan} ${s.nama}`}>
                                {s.rekening.map((r) => <option key={r.id} value={r.id}>{r.kode} {r.uraian}</option>)}
                            </optgroup>
                        ))}
                    </select>
                </label>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 @4xl:grid-cols-3">
                    <label className={LABEL}>Metode
                        <select required {...kolom("metode")} className={INPUT}>
                            <option value="">Pilih metode</option>
                            {METODE_PENGADAAN.map((m) => <option key={m}>{m}</option>)}
                        </select>
                    </label>
                    <label className={LABEL}>Kode RUP (opsional)
                        <input {...kolom("kodeRup")} className={INPUT} />
                    </label>
                    <label className={LABEL}>HPS (opsional)
                        <InputRupiah min={0.01} {...kolom("hps")} onChange={nominal("hps")} className={INPUT} />
                    </label>
                </div>
            </section>

            <div className="grid items-start gap-4 @4xl:grid-cols-2">
            <section className="space-y-4 rounded-lg bg-white p-5">
                <div>
                    <h2 className="text-base font-semibold text-slate-900">Kontrak atau surat pesanan</h2>
                    <p className="text-sm text-slate-600">Kosongkan bila belum berkontrak.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className={LABEL}>Penyedia
                        <input {...kolom("penyedia")} placeholder="Nama CV, PT, atau toko" className={INPUT} />
                    </label>
                    <label className={LABEL}>Nomor kontrak
                        <input {...kolom("noKontrak")} className={INPUT} />
                    </label>
                    <label className={LABEL}>Tanggal kontrak
                        <input type="date" {...kolom("tglKontrak")} className={INPUT} />
                    </label>
                    <label className={LABEL}>Batas selesai
                        <input type="date" min={isi.tglKontrak || undefined} {...kolom("tglSelesai")} className={INPUT} />
                    </label>
                    <label className={LABEL}>Nilai kontrak termasuk pajak
                        <InputRupiah min={0.01} {...kolom("nilai")} onChange={nominal("nilai")} className={INPUT} />
                    </label>
                </div>
                {inputBerkas("urlKontrak", "Berkas kontrak")}
            </section>

            <section className="space-y-4 rounded-lg bg-white p-5">
                <div>
                    <h2 className="text-base font-semibold text-slate-900">Berita acara serah terima (BAST)</h2>
                    <p className="text-sm text-slate-600">Isi setelah pekerjaan diterima. Paket lalu dihitung selesai.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className={LABEL}>Nomor BAST
                        <input {...kolom("noBast")} className={INPUT} />
                    </label>
                    <label className={LABEL}>Tanggal BAST
                        <input type="date" min={isi.tglKontrak || undefined} {...kolom("tglBast")} className={INPUT} />
                    </label>
                </div>
                {inputBerkas("urlBast", "Berkas BAST")}
            </section>
            </div>

            {error && <p role="alert" className="rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{error}</p>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                {id && (
                    <button type="button" onClick={hapus} disabled={proses} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 sm:mr-auto">
                        <Trash2 className="size-4" aria-hidden="true" /> Hapus paket
                    </button>
                )}
                <button type="submit" disabled={proses} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                    {proses && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} {id ? "Simpan perubahan" : "Simpan paket"}
                </button>
            </div>
        </form>
    );
}
