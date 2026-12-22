"use client";

import { BarisKerangka } from "@/components/Kerangka";
import { ambil, kosongkanCache } from "@/lib/ambil";
import React, { useState, useEffect, useRef } from "react";
import {
    History, ArrowUpCircle, ArrowDownCircle, Search, Calendar,
    FileText, Layers, RefreshCcw, X, ChevronDown, Filter
} from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

interface LogAnggaran {
    id: string;
    subKegiatan: { nama: string; kodeKegiatan: string; tahun: number; };
    pengajuan?: { noSuratTugas: string; uraianKegiatan: string; };
    jumlah: string;
    tipe: "PENAMBAHAN" | "PENGURANGAN";
    keterangan: string;
    createdAt: string;
}

interface SubKegiatanList {
    id: number;
    nama: string;
    kodeKegiatan: string;
    tahun: number;
}

export default function HistoryAnggaranPage() {
    const [logs, setLogs] = useState<LogAnggaran[]>([]);
    const [listSub, setListSub] = useState<SubKegiatanList[]>([]);
    const [loading, setLoading] = useState(true);

    // Search & Type Filter (Client Side)
    const [searchTerm, setSearchTerm] = useState("");
    const [filterType, setFilterType] = useState("ALL");

    // Category & Date Filter (Server Side)
    const [selectedSub, setSelectedSub] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    // State untuk Searchable Dropdown Sub Kegiatan
    const [subSearchTerm, setSubSearchTerm] = useState("");
    const [isSubDropdownOpen, setIsSubDropdownOpen] = useState(false);
    const subDropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown saat klik di luar
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (subDropdownRef.current && !subDropdownRef.current.contains(event.target as Node)) {
                setIsSubDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchLogs = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (selectedSub) params.append("subKegiatanId", selectedSub);
            if (startDate) params.append("startDate", startDate);
            if (endDate) params.append("endDate", endDate);

            const data = await ambil<{ logs?: LogAnggaran[]; listSubKegiatan?: SubKegiatanList[] }>(`/api/history-anggaran?${params.toString()}`);
            setLogs(data.logs || []);
            setListSub(data.listSubKegiatan || []);
        } catch (error) {
            console.error("Fetch error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, [selectedSub, startDate, endDate]);

    // Logic Filter Sub Kegiatan Search
    const filteredSubOptions = listSub.filter(sub =>
        sub.nama.toLowerCase().includes(subSearchTerm.toLowerCase()) ||
        sub.kodeKegiatan.toLowerCase().includes(subSearchTerm.toLowerCase())
    );

    const selectedSubLabel = listSub.find(s => s.id.toString() === selectedSub)
        ? `${listSub.find(s => s.id.toString() === selectedSub)?.kodeKegiatan} - ${listSub.find(s => s.id.toString() === selectedSub)?.nama}`
        : "Semua Sub Kegiatan";

    const filteredLogs = logs.filter((log) => {
        const matchesSearch =
            log.subKegiatan.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
            log.keterangan.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = filterType === "ALL" || log.tipe === filterType;
        return matchesSearch && matchesType;
    });

    const formatCurrency = (amount: string) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency", currency: "IDR", minimumFractionDigits: 0,
        }).format(parseFloat(amount));
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <History className="w-6 h-6 text-brand-600" /> Riwayat Anggaran
                    </h1>
                    <p className="text-sm text-slate-600">Log perubahan pagu berdasarkan transaksi</p>
                </div>
                <button onClick={() => { kosongkanCache(); fetchLogs(); }} className="flex items-center gap-2 px-4 py-2 bg-white border rounded-lg text-sm hover:bg-slate-50 transition-colors">
                    <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </button>
            </div>

            {/* Filter Panel */}
            <div className="bg-white p-5 rounded-lg  space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Search Input */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                        <input
                            type="text"
                            placeholder="Cari keterangan..." aria-label="Cari keterangan"
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-transparent focus:border-brand-500 rounded-md text-sm outline-none transition-colors"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Searchable Dropdown Sub Kegiatan */}
                    <div className="relative" ref={subDropdownRef}>
                        <button
                            type="button"
                            onClick={() => setIsSubDropdownOpen(!isSubDropdownOpen)}
                            className="w-full px-4 py-2 bg-slate-50 border border-transparent rounded-md text-sm flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-colors"
                        >
                            <div className="flex items-center gap-2 overflow-hidden">
                                <Filter className="w-4 h-4 text-slate-600 flex-shrink-0" />
                                <span className="truncate text-slate-700 font-medium">
                                    {selectedSubLabel}
                                </span>
                            </div>
                            <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${isSubDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {isSubDropdownOpen && (
                            <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                                <div className="p-2 border-b bg-slate-50">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                                        <input
                                            type="text"
                                            className="w-full pl-8 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-brand-500"
                                            placeholder="Cari sub kegiatan..." aria-label="Cari sub kegiatan"
                                            value={subSearchTerm}
                                            onChange={(e) => setSubSearchTerm(e.target.value)}
                                            autoFocus
                                        />
                                    </div>
                                </div>
                                <div className="max-h-60 overflow-y-auto">
                                    <button
                                        type="button"
                                        onClick={() => { setSelectedSub(""); setIsSubDropdownOpen(false); setSubSearchTerm(""); }}
                                        className={`w-full text-left px-4 py-2 text-xs cursor-pointer hover:bg-slate-50 border-b border-slate-50 font-bold ${selectedSub === "" ? 'text-brand-600 bg-brand-50' : 'text-slate-600'}`}
                                    >
                                        Semua Sub Kegiatan
                                    </button>
                                    {filteredSubOptions.length > 0 ? (
                                        filteredSubOptions.map((sub) => (
                                            <button
                                                type="button"
                                                key={sub.id}
                                                onClick={() => {
                                                    setSelectedSub(sub.id.toString());
                                                    setIsSubDropdownOpen(false);
                                                    setSubSearchTerm("");
                                                }}
                                                className={`w-full text-left px-4 py-2 text-xs cursor-pointer transition-colors hover:bg-slate-50 ${selectedSub === sub.id.toString() ? 'bg-brand-50 text-brand-600 font-bold' : 'text-slate-600'}`}
                                            >
                                                <div className="font-bold text-xs text-brand-700 ">{sub.kodeKegiatan} ({sub.tahun})</div>
                                                <div className="truncate">{sub.nama}</div>
                                            </button>
                                        ))
                                    ) : (
                                        <div className="px-4 py-3 text-xs text-slate-600 text-center">Data tidak ditemukan</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Start Date */}
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                        <input
                            type="date" aria-label="Dari tanggal"
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-transparent focus:border-brand-500 rounded-md text-sm outline-none"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>

                    {/* End Date */}
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                        <input
                            type="date" aria-label="Sampai tanggal"
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-transparent focus:border-brand-500 rounded-md text-sm outline-none"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>
                </div>

                {/* Tipe Filter & Reset */}
                <div className="flex items-center justify-between border-t pt-4">
                    <div className="flex gap-2">
                        {["ALL", "PENGURANGAN", "PENAMBAHAN"].map((t) => (
                            <button
                                key={t}
                                onClick={() => setFilterType(t)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                                    filterType === t
                                        ? 'bg-brand-600 text-white '
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {t === "ALL"
                                    ? "Semua Tipe"
                                    : t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()}
                            </button>
                        ))}
                    </div>
                    {(startDate || endDate || selectedSub) && (
                        <button
                            onClick={() => { setStartDate(""); setEndDate(""); setSelectedSub(""); }}
                            className="text-xs font-bold text-red-700 flex items-center gap-1 hover:underline"
                        >
                            <X className="w-3 h-3" /> Reset Filter
                        </button>
                    )}
                </div>
            </div>

            {/* Table (Isinya tetap sama) */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                        <tr className="bg-slate-100 text-xs font-semibold text-slate-700">
                            <th scope="col" className="px-6 py-3 ">Waktu</th>
                            <th scope="col" className="px-6 py-3 ">Sub Kegiatan</th>
                            <th scope="col" className="px-6 py-3 ">Keterangan</th>
                            <th scope="col" className="px-6 py-3 text-right">Jumlah</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <BarisKerangka kolom={4} />
                        ) : filteredLogs.length > 0 ? (
                            filteredLogs.map((log) => (
                                <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-semibold">{format(new Date(log.createdAt), "dd MMM yyyy", { locale: localeId })}</div>
                                        <div className="text-xs text-slate-600 font-medium ">{format(new Date(log.createdAt), "HH:mm")} WIB</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="text-xs font-bold text-brand-600 mb-0.5">{log.subKegiatan.kodeKegiatan} ({log.subKegiatan.tahun})</div>
                                        <div className="text-sm text-slate-600 line-clamp-1">{log.subKegiatan.nama}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="text-sm font-medium text-slate-700">{log.keterangan}</div>
                                        {log.pengajuan && (
                                            <div className="mt-1 flex items-center gap-1.5">
                                                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 flex items-center gap-1">
                                                        <FileText className="w-3 h-3" /> {log.pengajuan.noSuratTugas}
                                                    </span>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className={`flex items-center justify-end gap-1.5 font-bold ${log.tipe === 'PENAMBAHAN' ? 'text-emerald-700' : 'text-red-600'}`}>
                                            {log.tipe === 'PENAMBAHAN' ? <ArrowUpCircle className="w-4 h-4" /> : <ArrowDownCircle className="w-4 h-4" />}
                                            <span>{formatCurrency(log.jumlah)}</span>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={4} className="px-6 py-20 text-center">
                                    <div className="flex flex-col items-center gap-2 opacity-40">
                                        <History className="w-10 h-10" />
                                        <p className="text-sm font-medium">Data riwayat tidak ditemukan</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}