// app/dashboard/pengajuan/FilterSection.tsx
"use client";

import { Search } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

const FIELD = "min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-900";

export default function FilterSection() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const nilai = (key: string) => searchParams.get(key) ?? "";

    const terapkan = (form: HTMLFormElement) => {
        const params = new URLSearchParams();
        for (const [key, value] of new FormData(form)) {
            if (value) params.set(key, value.toString().trim());
        }
        router.push(`/dashboard/pengajuan?${params}`);
    };

    return (
        <form
            role="search"
            onSubmit={(e) => { e.preventDefault(); terapkan(e.currentTarget); }}
            className="grid gap-4 rounded-lg bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_10rem_10rem_auto] lg:items-end"
        >
            <div className="sm:col-span-2 lg:col-span-1">
                <label htmlFor="filter-q" className="mb-1 block text-xs font-semibold text-slate-700">Cari kegiatan, nomor surat, atau tujuan</label>
                <div className="flex gap-2">
                    <input id="filter-q" name="q" type="search" defaultValue={nilai("q")} className={FIELD} />
                    <button type="submit" aria-label="Cari" className="flex size-11 shrink-0 items-center justify-center rounded-md bg-ink text-white transition-colors hover:bg-ink-soft">
                        <Search className="size-4" />
                    </button>
                </div>
            </div>
            <div>
                <label htmlFor="filter-status" className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                <select id="filter-status" name="status" defaultValue={nilai("status")} onChange={(e) => terapkan(e.currentTarget.form!)} className={FIELD}>
                    <option value="">Semua status</option>
                    <option value="PENGAJUAN">Pengajuan Baru</option>
                    <option value="PERJALANAN_DINAS">Sedang Dinas</option>
                    <option value="PELAPORAN">Perlu Laporan</option>
                    <option value="PENCAIRAN">Selesai</option>
                    <option value="DITOLAK">Ditolak</option>
                    <option value="DIBATALKAN">Dibatalkan</option>
                </select>
            </div>
            <div>
                <label htmlFor="filter-from" className="mb-1 block text-xs font-semibold text-slate-700">Berangkat dari</label>
                <input id="filter-from" name="from" type="date" defaultValue={nilai("from")} onBlur={(e) => { if (e.target.value !== nilai("from")) terapkan(e.currentTarget.form!); }} className={FIELD} />
            </div>
            <div>
                <label htmlFor="filter-to" className="mb-1 block text-xs font-semibold text-slate-700">Sampai</label>
                <input id="filter-to" name="to" type="date" defaultValue={nilai("to")} onBlur={(e) => { if (e.target.value !== nilai("to")) terapkan(e.currentTarget.form!); }} className={FIELD} />
            </div>
            <button type="button" onClick={() => router.push('/dashboard/pengajuan')} className="min-h-11 rounded-md px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50">
                Reset
            </button>
        </form>
    );
}
