"use client";

import { useState } from "react";
import { useProses } from "@/lib/useProses";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { bacaXlsx } from "@/lib/bacaXlsx";
import { susunImpor, type BarisImpor, type Kolom, type PegawaiSikat } from "@/lib/imporPegawai";
import { showToast } from "@/lib/swal";
import { simpanImpor } from "./actions";

const LABEL: Record<Kolom, string> = { nip: "NIP", nama: "Nama", pangkatGol: "Pangkat", jabatan: "Jabatan" };
const KARTU = "rounded-lg bg-white p-5";
const CENTANG = "mt-0.5 size-5 shrink-0 accent-brand-600";
type Hasil = Exclude<ReturnType<typeof susunImpor>, { error: string }>;

export default function FormImpor({ pegawai, bidang }: { pegawai: PegawaiSikat[]; bidang: { id: number; nama: string }[] }) {
    const router = useRouter();
    const [proses, mulai] = useProses();
    const [error, setError] = useState("");
    const [hasil, setHasil] = useState<Hasil | null>(null);
    const [dilepas, setDilepas] = useState<Set<string>>(new Set());
    const [bidangBaru, setBidangBaru] = useState<Record<string, string>>({});

    const pilihBerkas = async (berkas?: File) => {
        setError("");
        setHasil(null);
        if (!berkas) return;
        try {
            const h = susunImpor(await bacaXlsx(berkas), pegawai);
            if ("error" in h) return setError(h.error);
            setDilepas(new Set(h.baris.flatMap((b) => b.beda.filter((x) => !x.pilih).map((x) => `${b.nip}:${x.kolom}`))));
            setHasil(h);
        } catch {
            setError("Berkas tidak bisa dibaca. Pakai berkas .xlsx dari tombol Excel di menu Data Pegawai SIPEDAS.");
        }
    };

    const dipilih = (kunci: string) => !dilepas.has(kunci);
    const ganti = (kunci: string) => setDilepas((lama) => {
        const isi = new Set(lama);
        if (!isi.delete(kunci)) isi.add(kunci);
        return isi;
    });

    const berubah = hasil?.baris.filter((b) => b.nipSikat && b.beda.length) ?? [];
    const baru = hasil?.baris.filter((b) => !b.nipSikat) ?? [];
    const sama = (hasil?.baris.length ?? 0) - berubah.length - baru.length;
    const jumlahUbah = berubah.filter((b) => b.beda.some((x) => dipilih(`${b.nip}:${x.kolom}`))).length;
    const baruDipilih = baru.filter((b) => dipilih(b.nip));

    const simpan = () => mulai(async () => {
        setError("");
        const jabatanDipakai = (b: BarisImpor) => (b.nipSikat ? dipilih(`${b.nip}:jabatan`) : dipilih(b.nip));
        const jawab = await simpanImpor({
            ubah: berubah.map((b) => ({ nipSikat: b.nipSikat!, ...Object.fromEntries(b.beda.filter((x) => dipilih(`${b.nip}:${x.kolom}`)).map((x) => [x.kolom, x.baru])) })).filter((u) => Object.keys(u).length > 1),
            baru: baruDipilih.map(({ nip, nama, pangkatGol, jabatan }) => ({ nip, nama, pangkatGol, jabatan, bidangId: Number(bidangBaru[nip]) || null })),
            jabatan: [...new Map(hasil!.baris.filter(jabatanDipakai).map((b) => [b.dataJabatan.nama, b.dataJabatan])).values()],
        }).catch(() => ({ error: "Koneksi gagal. Coba lagi." }));
        if (jawab.error) return setError(jawab.error);
        showToast("success", "Data pegawai tersimpan");
        router.push("/dashboard/master/pegawai");
    });

    return (
        <div className="space-y-4">
            <div className={KARTU}>
                <label htmlFor="berkas" className="block text-sm font-semibold text-slate-700">Berkas Excel SIPEDAS</label>
                <p id="ket-berkas" className="text-sm text-slate-600">Di SIPEDAS buka Pegawai, Data Pegawai, pilih OPD dinas ini, klik Filter, lalu Excel. Alamat, telepon, dan email di berkas tidak dikirim ke SIKAT.</p>
                <input id="berkas" type="file" accept=".xlsx" aria-describedby="ket-berkas" disabled={proses} onChange={(e) => pilihBerkas(e.target.files?.[0])}
                    className="mt-3 block min-h-11 w-full max-w-xl rounded-md border border-slate-300 bg-white p-1.5 text-sm text-slate-700 file:mr-4 file:min-h-8 file:cursor-pointer file:rounded-md file:border-0 file:bg-slate-100 file:px-4 file:font-semibold" />
            </div>
            {hasil && (
                <>
                    <p className="text-sm text-slate-700"><strong>{hasil.unit}</strong>: {hasil.baris.length} pegawai. {berubah.length} berbeda, {baru.length} belum ada di SIKAT, {sama} sudah sama.</p>
                    <div className="grid items-start gap-4 xl:grid-cols-2">
                        {berubah.length > 0 && (
                            <section aria-labelledby="berubah" className={KARTU}>
                                <h2 id="berubah" className="text-base font-semibold text-slate-900">Data berbeda</h2>
                                <p className="text-sm text-slate-600">Yang dicentang diganti dengan data SIPEDAS. Jabatan Plt. tidak dicentang karena SIPEDAS hanya mencatat jabatan definitif.</p>
                                <ul className="mt-2 divide-y divide-slate-100">
                                    {berubah.map((b) => (
                                        <li key={b.nip} className="py-3 text-sm">
                                            <p className="font-semibold text-slate-900">{b.nama}</p>
                                            {b.beda.map((x) => (
                                                <label key={x.kolom} className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
                                                    <input type="checkbox" checked={dipilih(`${b.nip}:${x.kolom}`)} onChange={() => ganti(`${b.nip}:${x.kolom}`)} className={CENTANG} />
                                                    <span className="min-w-0 text-slate-700">
                                                        {LABEL[x.kolom]}: <span className="text-slate-600 line-through">{x.lama}</span> menjadi <span className="font-semibold text-slate-900">{x.baru}</span>
                                                        {x.kolom === "nip" && <span className="block text-amber-800">NIP untuk masuk ikut berubah. Riwayat perjalanannya tetap.</span>}
                                                    </span>
                                                </label>
                                            ))}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                        <div className="space-y-4">
                            {baru.length > 0 && (
                                <section aria-labelledby="baru" className={KARTU}>
                                    <h2 id="baru" className="text-base font-semibold text-slate-900">Belum ada di SIKAT</h2>
                                    <p className="text-sm text-slate-600">Ditambahkan sebagai USER. Belum bisa masuk sampai kata sandinya Anda isi lewat Edit di Master pegawai.</p>
                                    <ul className="mt-2 divide-y divide-slate-100">
                                        {baru.map((b) => (
                                            <li key={b.nip} className="space-y-2 py-3 text-sm">
                                                <label className="flex min-h-11 cursor-pointer items-start gap-3">
                                                    <input type="checkbox" checked={dipilih(b.nip)} onChange={() => ganti(b.nip)} className={CENTANG} />
                                                    <span><span className="font-semibold text-slate-900">{b.nama}</span><span className="block text-slate-600">{b.nip}, {b.pangkatGol}</span><span className="block text-slate-600">{b.jabatan}</span></span>
                                                </label>
                                                <select aria-label={`Bidang ${b.nama}`} value={bidangBaru[b.nip] ?? ""} onChange={(e) => setBidangBaru({ ...bidangBaru, [b.nip]: e.target.value })} disabled={!dipilih(b.nip)}
                                                    className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-900 focus:border-brand-600 disabled:opacity-50">
                                                    <option value="">Tanpa bidang</option>
                                                    {bidang.map((d) => <option key={d.id} value={d.id}>{d.nama}</option>)}
                                                </select>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}
                            {hasil.tidakAda.length > 0 && (
                                <section aria-labelledby="tidak-ada" className={KARTU}>
                                    <h2 id="tidak-ada" className="text-base font-semibold text-slate-900">Tidak ada di berkas SIPEDAS</h2>
                                    <p className="text-sm text-slate-600">Mungkin pindah atau pensiun. Tidak dihapus; periksa sendiri di Master pegawai.</p>
                                    <ul className="mt-2 divide-y divide-slate-100">
                                        {hasil.tidakAda.map((p) => <li key={p.nip} className="py-2 text-sm"><span className="font-semibold text-slate-900">{p.nama}</span><span className="block text-slate-600">{p.nip}, {p.jabatan}</span></li>)}
                                    </ul>
                                </section>
                            )}
                        </div>
                    </div>
                </>
            )}
            {error && <p role="alert" className="rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{error}</p>}
            {hasil && (
                <button type="button" onClick={simpan} disabled={proses} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                    {proses && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Simpan: {jumlahUbah} diubah, {baruDipilih.length} ditambah
                </button>
            )}
        </div>
    );
}
