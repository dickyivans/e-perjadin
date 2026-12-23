"use client";

import InputRupiah from "@/components/InputRupiah";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { BarangDpa } from "@/lib/anggaran";
import { HASIL_VERIFIKASI, hitungPersiapan, KERTAS_KERJA, KUALIFIKASI, SURAT, VERIFIKASI, type Barang, type Persiapan } from "@/lib/persiapan";
import { showToast } from "@/lib/swal";
import { simpanPersiapan } from "../../actions";

interface Props {
    id: string;
    /** Barang di DPA rekening ini; volume = yang belum masuk paket lain */
    barangDpa: BarangDpa[];
    awal: Persiapan;
    namaPaket: string;
    kodeSurat: string;
    daftarPegawai: { nip: string; nama: string }[];
}
type KolomTeks = { [K in keyof Persiapan]: Persiapan[K] extends string ? K : never }[keyof Persiapan];

const INPUT = "mt-1.5 min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm font-normal text-slate-900 focus:border-brand-600";
const LABEL = "block text-sm font-semibold text-slate-700";
const KARTU = "space-y-4 rounded-lg bg-white p-5";
const JUDUL = "text-base font-semibold text-slate-900";
const SEKUNDER = "inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50";

const rupiah = (n: number) => `Rp ${(n || 0).toLocaleString("id-ID")}`;
const barangBaru = (uraian = ""): Barang => ({ uraian, spesifikasi: "", satuan: "", volume: 0, harga: 0, ppn: 0, kategori: "", produk: "", tautan: "", hargaTayang: [0, 0, 0] });
// Angka disimpan sebagai teks selama diketik; server yang mengubah dan memeriksanya
const ketik = (e: React.ChangeEvent<HTMLInputElement>) => e.target.value as unknown as number;

export default function FormPersiapan({ id, barangDpa, awal, namaPaket, kodeSurat, daftarPegawai }: Props) {
    const router = useRouter();
    const [isi, setIsi] = useState<Persiapan>(() => (awal.barang.length ? awal : { ...awal, barang: [barangBaru(namaPaket)] }));
    const [proses, setProses] = useState(false);
    const [error, setError] = useState("");
    const hitung = hitungPersiapan(isi);

    const ubah = (x: Partial<Persiapan>) => setIsi((s) => ({ ...s, ...x }));
    const ubahBarang = (i: number, x: Partial<Barang>) => setIsi((s) => ({ ...s, barang: s.barang.map((b, k) => (k === i ? { ...b, ...x } : b)) }));
    const ganti = <T,>(daftar: T[], i: number, nilai: T) => daftar.map((x, k) => (k === i ? nilai : x));
    const ambilDpa = (dpaId: string) => {
        const d = barangDpa.find((b) => b.id === dpaId);
        if (!d) return;
        const baru: Barang = { ...barangBaru(d.uraian), spesifikasi: d.spesifikasi, satuan: d.satuan, volume: d.volume, harga: d.harga, ppn: d.ppn, dpaId };
        // Baris yang belum diisi diganti, bukan disisakan kosong
        ubah({ barang: [...isi.barang.filter((b) => b.dpaId || Number(b.harga) > 0 || Number(b.volume) > 0), baru] });
    };
    const belumDiambil = barangDpa.filter((d) => !isi.barang.some((b) => b.dpaId === d.id));
    const kolom = (nama: KolomTeks) => ({
        value: isi[nama],
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => ubah({ [nama]: e.target.value }),
    });

    const simpan = async (e: React.FormEvent) => {
        e.preventDefault();
        setProses(true);
        setError("");
        const hasil = await simpanPersiapan(id, isi).catch(() => ({ error: "Koneksi gagal. Coba simpan lagi." }));
        if (!hasil.error) {
            showToast("success", "Data persiapan tersimpan");
            router.push(`/dashboard/pengadaan/${id}/dokumen`);
            return router.refresh();
        }
        setError(hasil.error);
        setProses(false);
    };

    const pilihPegawai = (nama: "pptkNip" | "paNip", label: string) => (
        <label className={LABEL}>{label}
            <select {...kolom(nama)} className={INPUT}>
                <option value="">Pilih pegawai</option>
                {daftarPegawai.map((p) => <option key={p.nip} value={p.nip}>{p.nama}</option>)}
            </select>
        </label>
    );

    return (
        <form onSubmit={simpan} className="space-y-4">
            <section className={KARTU}>
                <div>
                    <h2 className={JUDUL}>Program dan pejabat</h2>
                    <p className="text-sm text-slate-600">Tulis namanya saja. Kode program dan kegiatan diambil dari kode sub kegiatan.</p>
                </div>
                <div className="grid gap-4 xl:grid-cols-2">
                <label className={LABEL}>Program<input {...kolom("program")} placeholder="Program Penyelenggaraan Persandian untuk Pengamanan Informasi" className={INPUT} /></label>
                <label className={LABEL}>Kegiatan<input {...kolom("kegiatan")} className={INPUT} /></label>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <label className={LABEL}>Nomor DPA atau DPPA<input {...kolom("nomorDpa")} placeholder="DPPA/A.3/2.16.../001/2026" className={INPUT} /></label>
                    <label className={LABEL}>Sumber dana<input {...kolom("sumberDana")} placeholder="Contoh: APBDP" className={INPUT} /></label>
                    {pilihPegawai("pptkNip", "PPTK")}
                    {pilihPegawai("paNip", "Pengguna Anggaran atau PPK")}
                </div>
            </section>

            <section className={KARTU}>
                <div>
                    <h2 className={JUDUL}>Nomor dan tanggal surat</h2>
                    <p className="text-sm text-slate-600">Boleh dikosongkan. Yang kosong dicetak sebagai titik-titik.</p>
                </div>
                {SURAT.map((s) => {
                    const surat = isi.surat[s.kode];
                    const set = (x: Partial<typeof surat>) => ubah({ surat: { ...isi.surat, [s.kode]: { ...surat, ...x } } });
                    return (
                        <fieldset key={s.kode} className="grid grid-cols-1 gap-3 md:grid-cols-[10rem_1fr_12rem] md:items-center">
                            <legend className="sr-only">{s.label}</legend>
                            <span className="text-sm font-semibold text-slate-900" aria-hidden="true">{s.label}</span>
                            {s.bernomor ? (
                                <input aria-label={`Nomor ${s.label}`} value={surat.nomor} onChange={(e) => set({ nomor: e.target.value })} placeholder={`Nomor, misalnya 000.3.1/323/${kodeSurat}`} className={INPUT} />
                            ) : <span className="text-sm text-slate-600">Tanpa nomor</span>}
                            <input type="date" aria-label={`Tanggal ${s.label}`} value={surat.tanggal} onChange={(e) => set({ tanggal: e.target.value })} className={INPUT} />
                        </fieldset>
                    );
                })}
            </section>

            <section className={KARTU}>
                <div>
                    <h2 className={JUDUL}>Penyedia pembanding di e-katalog</h2>
                    <p className="text-sm text-slate-600">Harga tayangnya diisi di tiap barang.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {isi.penyedia.map((nama, i) => (
                        <label key={i} className={LABEL}>Penyedia {i + 1}
                            <input value={nama} onChange={(e) => ubah({ penyedia: ganti(isi.penyedia, i, e.target.value) })} className={INPUT} />
                            <span className="mt-1.5 block text-xs font-normal text-slate-600">{hitung.penyedia[i] === null ? "Harga belum lengkap" : `Total ${rupiah(hitung.penyedia[i])}`}</span>
                        </label>
                    ))}
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <label className={LABEL}>Penyedia terpilih
                        <select value={isi.terpilih ?? ""} onChange={(e) => ubah({ terpilih: e.target.value === "" ? null : Number(e.target.value) })} className={INPUT}>
                            <option value="">Belum dipilih</option>
                            {isi.penyedia.map((nama, i) => nama && <option key={i} value={i}>{nama}{i === hitung.termurah ? " (terendah)" : ""}</option>)}
                        </select>
                    </label>
                    <label className={LABEL}>Kualifikasi usaha
                        <select {...kolom("kualifikasi")} className={INPUT}><option value="">Pilih</option>{KUALIFIKASI.map((k) => <option key={k}>{k}</option>)}</select>
                    </label>
                    <label className={LABEL}>Perlu klarifikasi lapangan
                        <select {...kolom("klarifikasi")} className={INPUT}><option value="">Pilih</option><option>Ya</option><option>Tidak</option></select>
                    </label>
                </div>
            </section>

            <section className={KARTU}>
                <h2 className={JUDUL}>Rincian barang atau jasa</h2>
                {barangDpa.length > 0 && (
                    <label className={LABEL}>Ambil dari rincian DPA
                        <select value="" disabled={belumDiambil.length === 0} onChange={(e) => ambilDpa(e.target.value)} className={INPUT}>
                            <option value="">{belumDiambil.length ? "Pilih barang" : "Semua barang sudah diambil"}</option>
                            {belumDiambil.map((d) => <option key={d.id} value={d.id}>{d.uraian}{d.spesifikasi && ` (${d.spesifikasi})`}, {d.volume.toLocaleString("id-ID")} {d.satuan} x {rupiah(d.harga)}</option>)}
                        </select>
                    </label>
                )}
                {isi.barang.map((b, i) => (
                    <fieldset key={i} className="space-y-4 border-t border-slate-200 pt-4">
                        <legend className="sr-only">Barang {i + 1}</legend>
                        <div className="flex min-h-11 items-center justify-between gap-3">
                            <p className="text-sm font-semibold text-slate-900">Barang {i + 1}: {rupiah(hitung.barang[i].jumlah)}</p>
                            {isi.barang.length > 1 && (
                                <button type="button" onClick={() => ubah({ barang: isi.barang.filter((_, k) => k !== i) })} aria-label={`Hapus barang ${i + 1}`} className="inline-flex size-11 items-center justify-center rounded-md text-red-700 hover:bg-red-50">
                                    <Trash2 className="size-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <label className={LABEL}>Uraian<input required value={b.uraian} onChange={(e) => ubahBarang(i, { uraian: e.target.value })} placeholder="Contoh: Makanan Rapat" className={INPUT} /></label>
                            <label className={LABEL}>Spesifikasi<input value={b.spesifikasi} onChange={(e) => ubahBarang(i, { spesifikasi: e.target.value })} className={INPUT} /></label>
                        </div>
                        {b.dpaId && <p className="text-sm text-slate-600">Dari DPA, tersedia {(barangDpa.find((d) => d.id === b.dpaId)?.volume ?? 0).toLocaleString("id-ID")} {b.satuan}.</p>}
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                            <label className={LABEL}>Volume<input required type="number" inputMode="decimal" min={0.01} step="0.01" value={b.volume || ""} onChange={(e) => ubahBarang(i, { volume: ketik(e) })} className={INPUT} /></label>
                            <label className={LABEL}>Satuan<input required value={b.satuan} onChange={(e) => ubahBarang(i, { satuan: e.target.value })} placeholder="Porsi" className={INPUT} /></label>
                            <label className={LABEL}>Harga satuan<InputRupiah required min={0.01} value={b.harga || ""} onChange={(v) => ubahBarang(i, { harga: v as unknown as number })} className={INPUT} /></label>
                            <label className={LABEL}>PPN (%)<input type="number" inputMode="decimal" min={0} max={100} step="0.01" value={b.ppn} onChange={(e) => ubahBarang(i, { ppn: ketik(e) })} className={INPUT} /></label>
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            {isi.penyedia.map((nama, k) => (
                                <label key={k} className={LABEL}>Harga tayang {nama || `penyedia ${k + 1}`} (Rp)
                                    <InputRupiah value={b.hargaTayang[k] || ""} onChange={(v) => ubahBarang(i, { hargaTayang: ganti(b.hargaTayang, k, v as unknown as number) })} className={INPUT} />
                                </label>
                            ))}
                            <label className={LABEL}>Nama produk di katalog<input value={b.produk} onChange={(e) => ubahBarang(i, { produk: e.target.value })} placeholder="Nasi Box" className={INPUT} /></label>
                            <label className={LABEL}>Kategori katalog<input value={b.kategori} onChange={(e) => ubahBarang(i, { kategori: e.target.value })} placeholder="Jasa Layanan > Catering > Catering Box" className={INPUT} /></label>
                            <label className={LABEL}>Tautan produk<input type="url" value={b.tautan} onChange={(e) => ubahBarang(i, { tautan: e.target.value })} placeholder="https://katalog.inaproc.id/..." className={INPUT} /></label>
                        </div>
                    </fieldset>
                ))}
                <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-4">
                    <button type="button" onClick={() => ubah({ barang: [...isi.barang, barangBaru()] })} className={SEKUNDER}><Plus className="size-4" aria-hidden="true" /> Tambah barang</button>
                    <p className="text-sm text-slate-700">Jumlah, sekaligus HPS paket: <strong className="text-slate-900">{rupiah(hitung.total)}</strong></p>
                </div>
                <label className={`${LABEL} md:max-w-xs`}>Pagu paket di RUP (Rp)
                    <InputRupiah required min={0.01} value={isi.paguPaket || ""} onChange={(v) => ubah({ paguPaket: v as unknown as number })} className={INPUT} />
                </label>
            </section>

            <section className={KARTU}>
                <h2 className={JUDUL}>Spesifikasi teknis</h2>
                <label className={LABEL}>Spesifikasi fungsi umum<textarea {...kolom("fungsi")} className={`${INPUT} min-h-32 py-3`} /></label>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className={LABEL}>Batas pelaksanaan<input type="date" {...kolom("batasWaktu")} className={INPUT} /></label>
                    <label className={LABEL}>Lokasi kedatangan barang<input {...kolom("lokasi")} className={INPUT} /></label>
                    <label className={LABEL}>Pengiriman dan pengepakan<input {...kolom("pengiriman")} className={INPUT} /></label>
                    <label className={LABEL}>Garansi (opsional)<input {...kolom("garansi")} className={INPUT} /></label>
                </div>
            </section>

            <div className="grid items-start gap-4 xl:grid-cols-2">
            <section className={KARTU}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className={JUDUL}>Verifikasi penyedia terpilih</h2>
                        <p className="text-sm text-slate-600">Pilih tanda minus untuk syarat yang tidak berlaku.</p>
                    </div>
                    <button type="button" onClick={() => ubah({ verifikasi: isi.verifikasi.map((v) => v || "Memenuhi") })} className={SEKUNDER}>Isi yang kosong: Memenuhi</button>
                </div>
                <ol className="divide-y divide-slate-100">
                    {VERIFIKASI.map((syarat, i) => (
                        <li key={syarat} className="py-2">
                            <label className="grid grid-cols-1 items-center gap-x-4 text-sm text-slate-800 md:grid-cols-[1fr_12rem]">
                                <span>{i + 1}. {syarat}</span>
                                <select value={isi.verifikasi[i]} onChange={(e) => ubah({ verifikasi: ganti(isi.verifikasi, i, e.target.value) })} className={INPUT}>
                                    <option value="">Belum diperiksa</option>{HASIL_VERIFIKASI.map((h) => <option key={h}>{h}</option>)}
                                </select>
                            </label>
                        </li>
                    ))}
                </ol>
            </section>

            <section className={KARTU}>
                <div>
                    <h2 className={JUDUL}>Kertas kerja</h2>
                    <p className="text-sm text-slate-600">Metode, sumber dana, nilai, waktu, dan jumlah penyedia terisi otomatis. Bagian khusus konstruksi dicetak kosong.</p>
                </div>
                {KERTAS_KERJA.filter((k) => !k.konstruksi).map((k) => (
                    <fieldset key={k.judul} className="border-t border-slate-200 pt-4">
                        <legend className="sr-only">{k.judul}</legend>
                        <p className="text-sm font-semibold text-slate-900" aria-hidden="true">{k.judul}</p>
                        {k.butir.filter((b) => b.kunci).map((b) => {
                            const atur = { value: isi.kertasKerja[b.kunci!] ?? "", onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => ubah({ kertasKerja: { ...isi.kertasKerja, [b.kunci!]: e.target.value } }), className: INPUT };
                            return (
                                <label key={b.kunci} className="grid grid-cols-1 items-center gap-x-4 py-2 text-sm text-slate-800 md:grid-cols-[1fr_12rem]">
                                    <span>{b.teks}</span>
                                    {b.pilihan ? <select {...atur}><option value="">Belum dijawab</option>{b.pilihan.map((p) => <option key={p}>{p}</option>)}</select> : <input {...atur} />}
                                </label>
                            );
                        })}
                    </fieldset>
                ))}
            </section>
            </div>

            {error && <p role="alert" className="rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{error}</p>}
            <div className="flex sm:justify-end">
                <button type="submit" disabled={proses} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50 sm:w-auto">
                    {proses && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Simpan dan lihat dokumen
                </button>
            </div>
        </form>
    );
}
