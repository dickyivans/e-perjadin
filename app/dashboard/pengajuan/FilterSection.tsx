// app/dashboard/pengajuan/FilterSection.tsx
"use client";

import { Search, Filter as FilterIcon, Calendar } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyboardEvent } from "react";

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
        params.set("page", "1");
        router.push(`/dashboard/pengajuan?${params.toString()}`);
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Search Bar */}
                <div className="md:col-span-5 relative">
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

                {/* Status Filter */}
                <div className="md:col-span-3 relative">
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

                {/* Date From */}
                <div className="md:col-span-2 relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                        type="date"
                        onChange={(e) => handleFilterChange('from', e.target.value)}
                        defaultValue={searchParams.get('from') || ''}
                        className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
                    />
                    <span className="absolute -top-2 left-4 px-1 bg-white text-[10px] font-bold text-slate-400 uppercase">Dari</span>
                </div>

                {/* Date To */}
                <div className="md:col-span-2 relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                        type="date"
                        onChange={(e) => handleFilterChange('to', e.target.value)}
                        defaultValue={searchParams.get('to') || ''}
                        className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
                    />
                    <span className="absolute -top-2 left-4 px-1 bg-white text-[10px] font-bold text-slate-400 uppercase">Sampai</span>
                </div>
            </div>

            <div className="flex justify-end">
                <button
                    onClick={() => router.push('/dashboard/pengajuan')}
                    className="text-slate-500 hover:text-indigo-600 px-4 py-2 font-bold text-xs uppercase tracking-widest transition-all"
                >
                    Reset Filter
                </button>
            </div>
        </div>
    );
}