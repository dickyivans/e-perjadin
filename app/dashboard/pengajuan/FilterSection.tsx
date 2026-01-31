"use client";

import { Search, Filter as FilterIcon } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import {KeyboardEvent} from "react";

export default function FilterSection() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const handleFilterChange = (key: string, value: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value && value !== "ALL") {
            params.set(key, value);
        } else {
            params.delete(key);
        }
        params.set("page", "1"); // Reset ke halaman 1 saat filter berubah
        router.push(`/dashboard/pengajuan?${params.toString()}`);
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                    type="text"
                    defaultValue={searchParams.get('q') || ''}
                    onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                        if (e.key === 'Enter') handleFilterChange('q', (e.target as HTMLInputElement).value);
                    }}
                    placeholder="Cari kegiatan (Lalu tekan Enter)..."
                    className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
                />
            </div>
            <div className="relative">
                <FilterIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                    onChange={(e) => handleFilterChange('status', e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer shadow-sm"
                    defaultValue={searchParams.get('status') || "ALL"}
                >
                    <option value="ALL">Semua Status</option>
                    <option value="PENGAJUAN">Draft Pengajuan</option>
                    <option value="PERJALANAN_DINAS">Sedang Perjadin</option>
                    <option value="PELAPORAN">Perlu Laporan</option>
                    <option value="PENCAIRAN">Sudah Cair</option>
                    <option value="DITOLAK">Ditolak</option>
                </select>
            </div>
            <button
                onClick={() => router.push('/dashboard/pengajuan')}
                className="bg-slate-100 text-slate-600 rounded-2xl px-4 py-3 font-bold text-sm hover:bg-slate-200 transition-all"
            >
                Reset
            </button>
        </div>
    );
}