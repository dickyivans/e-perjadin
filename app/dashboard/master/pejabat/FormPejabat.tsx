"use client";

import { useState } from "react";
import { useProses } from "@/lib/useProses";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { JABATAN } from "@/lib/pejabat";
import { confirmDestructive, showToast } from "@/lib/swal";
import { hapusMasaJabatan, tambahMasaJabatan } from "./actions";

const INPUT = "mt-1.5 min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm font-normal text-slate-900 focus:border-brand-600";
const LABEL = "block text-sm font-semibold text-slate-700";
const GAGAL = { error: "Koneksi gagal. Coba lagi." };

interface Props {
    dinasId: number;
    daftarDinas: { id: number; nama: string }[];
    daftarPegawai: { nip: string; nama: string }[];
}

export function FormPejabat({ dinasId, daftarDinas, daftarPegawai }: Props) {
    const router = useRouter();
    const [proses, mulai] = useProses();
    const [error, setError] = useState("");

    const simpan = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const isi = Object.fromEntries(new FormData(form)) as Record<"jabatan" | "nip" | "mulai", string>;
        mulai(async () => {
            const hasil = await tambahMasaJabatan({ dinasId, ...isi }).catch(() => GAGAL);
            setError(hasil.error ?? "");
            if (hasil.error) return;
            form.reset();
            showToast("success", "Masa jabatan tersimpan");
        });
    };

    return (
        <div className="space-y-4 rounded-lg bg-white p-5">
            <label className={LABEL}>Perangkat daerah
                <select value={dinasId} onChange={(e) => router.push(`/dashboard/master/pejabat?dinas=${e.target.value}`)} className={INPUT}>
                    {daftarDinas.map((d) => <option key={d.id} value={d.id}>{d.nama}</option>)}
                </select>
            </label>
            <form onSubmit={simpan} className="space-y-4 border-t border-slate-200 pt-4">
                <div>
                    <h2 className="text-base font-semibold text-slate-900">Catat pejabat baru</h2>
                    <p className="text-sm text-slate-600">Boleh dicatat sebelum tanggalnya. Hak akses login tetap diatur lewat peran di menu Pegawai.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <label className={LABEL}>Jabatan
                        <select name="jabatan" required className={INPUT}>{Object.entries(JABATAN).map(([kode, label]) => <option key={kode} value={kode}>{label}</option>)}</select>
                    </label>
                    <label className={LABEL}>Pegawai
                        <select name="nip" required className={INPUT}><option value="">Pilih pegawai</option>{daftarPegawai.map((p) => <option key={p.nip} value={p.nip}>{p.nama}</option>)}</select>
                    </label>
                    <label className={LABEL}>Mulai menjabat<input type="date" name="mulai" required className={INPUT} /></label>
                </div>
                {error && <p role="alert" className="rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{error}</p>}
                <button type="submit" disabled={proses} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand-600 px-8 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                    {proses && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Simpan
                </button>
            </form>
        </div>
    );
}

export function TombolHapus({ id, nama }: { id: number; nama: string }) {
    const [proses, mulai] = useProses();
    const hapus = async () => {
        const jawab = await confirmDestructive("Hapus catatan ini?", `Dokumen pada masa jabatan ${nama} akan memakai pejabat lain. Data pegawainya tidak dihapus.`, "Ya, hapus");
        if (!jawab.isConfirmed) return;
        mulai(async () => {
            const hasil = await hapusMasaJabatan(id).catch(() => GAGAL);
            if (hasil.error) showToast("error", hasil.error);
            else showToast("success", "Catatan dihapus");
        });
    };
    return (
        <button type="button" onClick={hapus} disabled={proses} aria-label={`Hapus masa jabatan ${nama}`} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-red-700 hover:bg-red-50 disabled:opacity-50">
            {proses ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Trash2 className="size-4" aria-hidden="true" />}
        </button>
    );
}
