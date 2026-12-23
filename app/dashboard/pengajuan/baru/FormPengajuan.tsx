"use client";

import InputRupiah from "@/components/InputRupiah";
import { pilihTahun, tolakLebih } from "@/lib/anggaran";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Loader2, Plus, Trash2, X } from "lucide-react";
import { createPengajuan, updatePengajuan } from "./actions";
import Pilih from "./Pilih";
import { Pegawai, PerangkatDaerah, Bidang, SubKegiatan } from "./types";

interface FormProps {
    daftarPegawai: Pegawai[];
    daftarPD: PerangkatDaerah[];
    daftarBidang: Bidang[];
    daftarSubKegiatan: SubKegiatan[];
    userPdId: number | null;
    initial?: PengajuanAwal; // diisi = mode edit
}

export interface PengajuanAwal {
    id: string;
    pdId: string;
    bidangId: string;
    subKegiatanId: string;
    tahun: number;
    rekeningId: string;
    perkiraanBiaya: string; // kosong = pengajuan lama
    sudahLapor: boolean;
    uraian: string;
    tglMulai: string; // yyyy-mm-dd
    tglSelesai: string;
    tujuan: string[];
    jenisPerjadin: string;
    pegawai: string[]; // sudah terurut
    pptkNip: string;
    penerimaNip: string; // penerima kuitansi total, kosong = PPTK
    noSuratTugas: string;
    noSPPD: string;
}

const rp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const kelasLabel = "mb-1.5 block text-sm font-semibold text-slate-700";
const kelasInput = (salah?: string) => `min-h-11 w-full border bg-white px-4 text-sm text-slate-900 ${salah ? "border-red-600" : "border-slate-300 hover:border-slate-500"}`;

function Salah({ id, teks }: { id: string; teks?: string }) {
    return teks ? <p id={id} className="mt-1 text-xs font-semibold text-red-700">{teks}</p> : null;
}

export default function FormPengajuan({ daftarPegawai, daftarPD, daftarBidang, daftarSubKegiatan, userPdId, initial }: FormProps) {
    const router = useRouter();
    const formRef = useRef<HTMLFormElement>(null);
    const [loading, setLoading] = useState(false);
    const [galat, setGalat] = useState("");
    const [diperiksa, setDiperiksa] = useState(false);

    const [tahun, setTahun] = useState(() => pilihTahun(initial?.tahun, daftarSubKegiatan.map((s) => s.tahun)).tahun);
    const [pd, setPd] = useState(initial?.pdId ?? userPdId?.toString() ?? "");
    const [bidang, setBidang] = useState(initial?.bidangId ?? "");
    const [subKeg, setSubKeg] = useState(initial?.subKegiatanId ?? "");
    const [rekening, setRekening] = useState(initial?.rekeningId ?? "");
    const [perkiraan, setPerkiraan] = useState(initial?.perkiraanBiaya ?? "");
    const [uraian, setUraian] = useState(initial?.uraian ?? "");
    const [tglMulai, setTglMulai] = useState(initial?.tglMulai ?? "");
    const [tglSelesai, setTglSelesai] = useState(initial?.tglSelesai ?? "");
    const [tujuan, setTujuan] = useState<string[]>(initial?.tujuan.length ? initial.tujuan : [""]);
    const [jenis, setJenis] = useState(initial?.jenisPerjadin === "Luar Provinsi" ? "Luar Provinsi" : "Dalam Provinsi");
    const [pelaksana, setPelaksana] = useState<string[]>(initial?.pegawai ?? []);
    const [pptk, setPptk] = useState(initial?.pptkNip ?? "");
    const [penerima, setPenerima] = useState(initial?.penerimaNip ?? "");

    const [noSuratTugas, setNoSuratTugas] = useState(initial?.noSuratTugas ?? "");
    const [noSPPD, setNoSPPD] = useState(initial?.noSPPD ?? "");

    const daftarTahun = pilihTahun(tahun, daftarSubKegiatan.map((s) => s.tahun)).daftarTahun;
    const subBidang = (idBidang: string, thn: number) => daftarSubKegiatan.filter((s) => s.bidangId.toString() === idBidang && s.tahun === thn);

    // Pilihan yang hanya satu langsung diisi
    const gantiSub = (s?: SubKegiatan) => {
        setSubKeg(s?.id.toString() ?? "");
        setRekening(s?.rekening.length === 1 ? s.rekening[0].id.toString() : "");
    };
    const gantiBidang = (idBidang: string, thn = tahun) => {
        setBidang(idBidang);
        const daftar = subBidang(idBidang, thn);
        gantiSub(daftar.length === 1 ? daftar[0] : undefined);
    };

    const subAktif = daftarSubKegiatan.find((s) => s.id.toString() === subKeg);
    const rekAktif = subAktif?.rekening.find((r) => r.id.toString() === rekening);
    // Sisa mengikuti rekening yang dipilih; tanpa rincian DPA memakai pagu sub kegiatan
    const pagu = rekAktif?.pagu ?? subAktif?.paguAnggaran ?? 0;
    const sisa = pagu - (rekAktif?.realisasi ?? subAktif?.paguTerpakai ?? 0);
    const dipesan = rekAktif?.dipesan ?? 0;
    const biaya = Number(perkiraan) || 0;
    // Sama dengan server: rekening dan perkiraan yang sudah tersimpan tetap boleh dipakai saat edit
    const tetap = !!initial && (initial.sudahLapor || (rekening === initial.rekeningId && biaya <= Number(initial.perkiraanBiaya)));
    const melebihi = rekAktif && !tetap ? tolakLebih(rekAktif.kode, sisa, biaya || 0.01, dipesan) : null;
    const pesanAnggaran = melebihi && !biaya ? `Sisa rekening ${rekAktif?.kode} sudah habis. Pilih rekening lain atau minta pagunya ditambah di Rincian DPA.` : melebihi;

    const hari = tglMulai && tglSelesai ? Math.round((Date.parse(tglSelesai) - Date.parse(tglMulai)) / 86_400_000) + 1 : 0;
    const wajibBiaya = !initial || !!initial.perkiraanBiaya;

    const kesalahan = {
        pd: !pd && "Pilih perangkat daerah.",
        bidang: !bidang && "Pilih bidang.",
        subKeg: !subKeg && "Pilih sub kegiatan.",
        rekening: !!subAktif?.rekening.length && !rekAktif && "Pilih rekening belanja.",
        biaya: (wajibBiaya || perkiraan !== "") && biaya <= 0 && "Isi perkiraan biaya, lebih dari nol.",
        uraian: !uraian.trim() && "Isi uraian tugas.",
        tglMulai: !tglMulai ? "Isi tanggal mulai." : Number(tglMulai.slice(0, 4)) !== tahun && `Harus di tahun ${tahun}.`,
        tglSelesai: !tglSelesai ? "Isi tanggal selesai." : hari < 1 && tglMulai !== "" && "Tidak boleh sebelum tanggal mulai.",
        tujuan: !tujuan.some((t) => t.trim()) && "Isi minimal satu tujuan.",
        pelaksana: pelaksana.length === 0 && "Pilih minimal satu pelaksana.",
    };
    const jumlahSalah = Object.values(kesalahan).filter(Boolean).length;
    const salah = (k: keyof typeof kesalahan) => (diperiksa && kesalahan[k]) || undefined;

    const opsiPegawai = daftarPegawai.map((p) => ({ id: p.nip, nama: p.nama, ket: p.nip }));
    const pindah = (i: number, arah: -1 | 1) => setPelaksana((lama) => {
        const next = [...lama];
        [next[i], next[i + arah]] = [next[i + arah], next[i]];
        return next;
    });

    const kirim = async (e: React.FormEvent) => {
        e.preventDefault();
        setGalat("");
        setDiperiksa(true);
        if (jumlahSalah > 0) {
            // Tunggu tanda salahnya tampil, lalu bawa ke isian pertama yang perlu dibetulkan
            setTimeout(() => formRef.current?.querySelector<HTMLElement>("[data-salah]")?.focus());
            return;
        }
        setLoading(true);
        const data = {
            uraian,
            pdId: pd,
            subKegiatanId: subKeg,
            rekeningId: rekAktif?.id.toString(),
            perkiraanBiaya: perkiraan,
            tglMulai,
            tglSelesai,
            tujuan: tujuan.filter((t) => t.trim()),
            jenisPerjadin: jenis,
            pegawai: pelaksana,
            pptkNip: pptk || undefined,
            penerimaNip: penerima || undefined,
            noSuratTugas,
            noSPPD,
        };
        try {
            const res = initial ? await updatePengajuan(initial.id, data) : await createPengajuan(data);
            if (res.success) {
                router.push(`/dashboard/pengajuan/${res.id}`);
                router.refresh();
                return; // tombol tetap mati sampai halaman berganti
            }
            setGalat(res.error ?? "Perjalanan gagal disimpan. Coba lagi.");
        } catch {
            setGalat("Server tidak bisa dihubungi. Periksa koneksi lalu coba lagi.");
        }
        setLoading(false);
    };

    const tandai = (k: keyof typeof kesalahan) => ({
        "aria-invalid": salah(k) ? true : undefined,
        "aria-describedby": salah(k) ? `salah-${k}` : undefined,
        "data-salah": salah(k) ? "" : undefined,
    });
    const pesanBawah = galat || pesanAnggaran || (diperiksa && jumlahSalah > 0 ? `${jumlahSalah} isian belum benar. Lihat tanda merah di formulir.` : "");

    return (
        <form ref={formRef} onSubmit={kirim} noValidate className="space-y-4">
            <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                <section aria-labelledby="judul-anggaran" className="space-y-4 rounded-lg bg-white p-5">
                    <h2 id="judul-anggaran" className="text-base font-semibold text-slate-900">Anggaran</h2>
                    <div className={daftarPD.length > 1 ? "grid grid-cols-[6.5rem_1fr] gap-3" : ""}>
                        <div>
                            <label htmlFor="tahun" className={kelasLabel}>Tahun</label>
                            <select id="tahun" value={tahun} onChange={(e) => { const t = Number(e.target.value); setTahun(t); gantiBidang(bidang, t); }} className={kelasInput()}>
                                {daftarTahun.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        {daftarPD.length > 1 && (
                            <Pilih label="Perangkat daerah" kosong="Pilih perangkat daerah" nilai={pd} salah={salah("pd")}
                                opsi={daftarPD.map((p) => ({ id: p.id.toString(), nama: p.nama }))}
                                onPilih={(id) => { setPd(id); gantiBidang(""); }} />
                        )}
                    </div>
                    <Pilih label="Bidang" kosong="Pilih bidang" nilai={bidang} disabled={!pd} salah={salah("bidang")}
                        opsi={daftarBidang.filter((b) => b.perangkatDaerahId.toString() === pd).map((b) => ({ id: b.id.toString(), nama: b.nama }))}
                        onPilih={(id) => gantiBidang(id)} />
                    <Pilih label="Sub kegiatan" kosong={bidang ? "Pilih sub kegiatan" : "Pilih bidang dulu"} nilai={subKeg} disabled={!bidang} salah={salah("subKeg")}
                        opsi={subBidang(bidang, tahun).map((s) => ({ id: s.id.toString(), nama: s.nama, ket: s.kodeKegiatan }))}
                        onPilih={(id) => gantiSub(daftarSubKegiatan.find((s) => s.id.toString() === id))} />
                    {!!subAktif?.rekening.length && (
                        <Pilih label="Rekening belanja" kosong="Pilih rekening" nilai={rekening} salah={salah("rekening")}
                            opsi={subAktif.rekening.map((r) => ({ id: r.id.toString(), nama: r.uraian, ket: `${r.kode}, sisa ${rp(r.pagu - r.realisasi)}` }))}
                            onPilih={setRekening} />
                    )}
                    <div>
                        <label htmlFor="biaya" className={kelasLabel}>Perkiraan biaya</label>
                        <InputRupiah id="biaya" min={1} value={perkiraan} onChange={setPerkiraan} {...tandai("biaya")} className={kelasInput(salah("biaya"))} />
                        <Salah id="salah-biaya" teks={salah("biaya")} />
                        <p className="mt-1 text-xs text-slate-600">{biaya > 0 && <strong className="text-slate-900">{rp(biaya)}. </strong>}Total semua pelaksana: transportasi, penginapan, uang harian.</p>
                    </div>
                    {subAktif && (
                        <dl className="space-y-1.5 rounded-lg bg-slate-100 p-4 text-sm tabular-nums">
                            {([
                                ["Pagu", pagu],
                                [rekAktif ? "Sisa rekening" : "Sisa anggaran", sisa],
                                ...(dipesan > 0 ? [["Dipesan perjalanan lain", dipesan]] : []),
                                ...(biaya > 0 && !initial?.sudahLapor ? [["Sisa setelah perjalanan ini", sisa - dipesan - biaya]] : []),
                            ] as [string, number][]).map(([nama, n]) => (
                                <div key={nama} className="flex flex-wrap justify-between gap-x-3">
                                    <dt className="text-slate-700">{nama}</dt>
                                    <dd className={`font-semibold ${n < 0 ? "text-red-700" : "text-slate-900"}`}>{rp(n)}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                </section>

                <section aria-labelledby="judul-perjalanan" className="space-y-4 rounded-lg bg-white p-5">
                    <h2 id="judul-perjalanan" className="text-base font-semibold text-slate-900">Perjalanan</h2>
                    <div>
                        <label htmlFor="uraian" className={kelasLabel}>Uraian tugas</label>
                        <textarea id="uraian" rows={4} value={uraian} onChange={(e) => setUraian(e.target.value)} placeholder="Contoh: Koordinasi teknis pelaksanaan kegiatan" {...tandai("uraian")} className={`${kelasInput(salah("uraian"))} block py-3`} />
                        <Salah id="salah-uraian" teks={salah("uraian")} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="mulai" className={kelasLabel}>Tanggal mulai</label>
                            <input id="mulai" type="date" min={`${tahun}-01-01`} max={`${tahun}-12-31`} value={tglMulai}
                                onChange={(e) => { setTglMulai(e.target.value); if (!tglSelesai) setTglSelesai(e.target.value); }}
                                {...tandai("tglMulai")} className={`${kelasInput(salah("tglMulai"))} px-3`} />
                            <Salah id="salah-tglMulai" teks={salah("tglMulai")} />
                        </div>
                        <div>
                            <label htmlFor="selesai" className={kelasLabel}>Tanggal selesai</label>
                            <input id="selesai" type="date" min={tglMulai || undefined} value={tglSelesai} onChange={(e) => setTglSelesai(e.target.value)} {...tandai("tglSelesai")} className={`${kelasInput(salah("tglSelesai"))} px-3`} />
                            <Salah id="salah-tglSelesai" teks={salah("tglSelesai")} />
                        </div>
                    </div>
                    <fieldset>
                        <legend className={kelasLabel}>Jenis perjalanan</legend>
                        <div className="grid grid-cols-2 gap-1 rounded-md bg-slate-100 p-1">
                            {["Dalam Provinsi", "Luar Provinsi"].map((j) => (
                                <label key={j} className="flex min-h-10 cursor-pointer items-center justify-center rounded-md px-2 text-center text-sm font-semibold text-slate-700 has-[:checked]:bg-brand-600 has-[:checked]:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600">
                                    <input type="radio" name="jenis" checked={jenis === j} onChange={() => setJenis(j)} className="sr-only" />{j}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <div className="space-y-3">
                        {tujuan.map((t, i) => (
                            <div key={i}>
                                <label htmlFor={`tujuan-${i}`} className={kelasLabel}>{i === 0 ? "Tujuan" : "Tujuan kedua"}</label>
                                <div className="flex gap-2">
                                    <input id={`tujuan-${i}`} value={t} onChange={(e) => setTujuan(tujuan.map((x, k) => (k === i ? e.target.value : x)))} placeholder="Contoh: Kota Pontianak" {...(i === 0 ? tandai("tujuan") : {})} className={kelasInput(i === 0 ? salah("tujuan") : undefined)} />
                                    {i > 0 && <button type="button" onClick={() => setTujuan(tujuan.slice(0, 1))} aria-label="Hapus tujuan kedua" className="flex size-11 shrink-0 items-center justify-center text-red-700 hover:bg-red-50"><Trash2 className="size-5" aria-hidden="true" /></button>}
                                </div>
                                {i === 0 && <Salah id="salah-tujuan" teks={salah("tujuan")} />}
                            </div>
                        ))}
                        {tujuan.length < 2 && (
                            <button type="button" onClick={() => setTujuan([...tujuan, ""])} className="inline-flex min-h-10 items-center gap-2 bg-slate-100 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-200">
                                <Plus className="size-4" aria-hidden="true" /> Tambah tujuan kedua
                            </button>
                        )}
                    </div>
                </section>

                <div className="space-y-4 md:col-span-2 xl:col-span-1">
                <section aria-labelledby="judul-pelaksana" className="grid gap-4 rounded-lg bg-white p-5 md:grid-cols-2 md:items-start xl:grid-cols-1">
                    <h2 id="judul-pelaksana" className="text-base font-semibold text-slate-900 md:col-span-2 xl:col-span-1">Pelaksana dan pejabat</h2>
                    <div className="space-y-3">
                        <Pilih label="Pelaksana" kosong={pelaksana.length ? `${pelaksana.length} orang dipilih` : "Pilih pelaksana"} nilai={pelaksana} opsi={opsiPegawai} salah={salah("pelaksana")}
                            bantuan="Urutannya dipakai di surat tugas."
                            onPilih={(nip) => setPelaksana((lama) => (lama.includes(nip) ? lama.filter((n) => n !== nip) : [...lama, nip]))} />
                        {pelaksana.length > 0 && (
                            <ol className="divide-y divide-slate-200">
                                {pelaksana.map((nip, i) => {
                                    const nama = daftarPegawai.find((p) => p.nip === nip)?.nama ?? nip;
                                    return (
                                        <li key={nip} className="flex items-center gap-2 py-2">
                                            <span className="w-5 shrink-0 text-sm font-semibold tabular-nums text-slate-600">{i + 1}.</span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-sm font-semibold leading-snug text-slate-900">{nama}</span>
                                                <span className="block text-xs tabular-nums text-slate-600">{nip}</span>
                                            </span>
                                            {pelaksana.length > 1 && <>
                                                <button type="button" disabled={i === 0} onClick={() => pindah(i, -1)} aria-label={`Naikkan urutan ${nama}`} className="flex size-8 shrink-0 items-center justify-center text-slate-700 enabled:hover:bg-slate-100 disabled:opacity-30"><ChevronUp className="size-4" aria-hidden="true" /></button>
                                                <button type="button" disabled={i === pelaksana.length - 1} onClick={() => pindah(i, 1)} aria-label={`Turunkan urutan ${nama}`} className="flex size-8 shrink-0 items-center justify-center text-slate-700 enabled:hover:bg-slate-100 disabled:opacity-30"><ChevronDown className="size-4" aria-hidden="true" /></button>
                                            </>}
                                            <button type="button" onClick={() => setPelaksana(pelaksana.filter((n) => n !== nip))} aria-label={`Hapus ${nama} dari pelaksana`} className="flex size-8 shrink-0 items-center justify-center text-red-700 hover:bg-red-50"><X className="size-4" aria-hidden="true" /></button>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </div>
                    <div className="space-y-4">
                        <Pilih label="PPTK" kosong="Belum ditentukan" nilai={pptk} opsi={[{ id: "", nama: "Belum ditentukan" }, ...opsiPegawai]} onPilih={setPptk} />
                        <Pilih label="Penerima kuitansi total" kosong="Sama dengan PPTK" nilai={penerima} opsi={[{ id: "", nama: "Sama dengan PPTK" }, ...opsiPegawai]} onPilih={setPenerima} />
                    </div>
                </section>
                <section aria-labelledby="judul-surat" className="space-y-4 rounded-lg bg-white p-5">
                    <h2 id="judul-surat" className="text-base font-semibold text-slate-900">Surat</h2>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="no-st" className={kelasLabel}>Nomor surat tugas</label>
                            <input id="no-st" value={noSuratTugas} onChange={(e) => setNoSuratTugas(e.target.value)} aria-describedby="surat-ket" className={kelasInput()} />
                        </div>
                        <div>
                            <label htmlFor="no-sppd" className={kelasLabel}>Nomor SPPD</label>
                            <input id="no-sppd" value={noSPPD} onChange={(e) => setNoSPPD(e.target.value)} aria-describedby="surat-ket" className={kelasInput()} />
                        </div>
                    </div>
                    <p id="surat-ket" className="text-xs text-slate-600">Boleh dikosongkan dulu, lalu diisi lewat Edit data.</p>
                </section>
                </div>
            </div>

            <div className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-lg sm:flex-row sm:items-center sm:justify-between sm:pl-5">
                {pesanBawah
                    ? <p role="alert" className="text-sm font-semibold text-red-700">{pesanBawah}</p>
                    : <p className="text-sm tabular-nums text-slate-700">{pelaksana.length} pelaksana, {Math.max(hari, 0)} hari, perkiraan {rp(biaya)}</p>}
                <button type="submit" disabled={loading || !!pesanAnggaran} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
                    {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} {loading ? "Menyimpan" : initial ? "Simpan perubahan" : "Buat perjalanan"}
                </button>
            </div>
        </form>
    );
}
