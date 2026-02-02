"use client";

import React, { useState, useEffect, useRef } from "react";
import {
    History, ArrowUpCircle, ArrowDownCircle, Search, Calendar,
    FileText, Layers, RefreshCcw, X, ChevronDown, Filter
} from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

interface LogAnggaran {
    id: string;
    subKegiatan: { nama: string; kodeKegiatan: string; };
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

            const res = await fetch(`/api/history-anggaran?${params.toString()}`);
            const data = await res.json();

            if (res.ok) {
                setLogs(data.logs || []);
                setListSub(data.listSubKegiatan || []);
            }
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
                        <History className="w-6 h-6 text-indigo-600" /> Riwayat Anggaran
                    </h1>
                    <p className="text-sm text-slate-500">Log perubahan pagu berdasarkan transaksi</p>
                </div>
                <button onClick={fetchLogs} className="flex items-center gap-2 px-4 py-2 bg-white border rounded-lg text-sm hover:bg-slate-50 transition-all">
                    <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </button>
            </div>

            {/* Filter Panel */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Search Input */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Cari keterangan..."
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-transparent focus:border-indigo-500 rounded-xl text-sm outline-none transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Searchable Dropdown Sub Kegiatan */}
                    <div className="relative" ref={subDropdownRef}>
                        <div
                            onClick={() => setIsSubDropdownOpen(!isSubDropdownOpen)}
                            className="w-full px-4 py-2 bg-slate-50 border border-transparent rounded-xl text-sm flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-all"
                        >
                            <div className="flex items-center gap-2 overflow-hidden">
                                <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                <span className="truncate text-slate-700 font-medium">
                                    {selectedSubLabel}
                                </span>
                            </div>
                            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isSubDropdownOpen ? 'rotate-180' : ''}`} />
                        </div>

                        {isSubDropdownOpen && (
                            <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                                <div className="p-2 border-b bg-slate-50">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                                        <input
                                            type="text"
                                            className="w-full pl-8 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-indigo-500"
                                            placeholder="Cari sub kegiatan..."
                                            value={subSearchTerm}
                                            onChange={(e) => setSubSearchTerm(e.target.value)}
                                            autoFocus
                                        />
                                    </div>
                                </div>
                                <div className="max-h-60 overflow-y-auto">
                                    <div
                                        onClick={() => { setSelectedSub(""); setIsSubDropdownOpen(false); setSubSearchTerm(""); }}
                                        className={`px-4 py-2 text-xs cursor-pointer hover:bg-slate-50 border-b border-slate-50 font-bold ${selectedSub === "" ? 'text-indigo-600 bg-indigo-50' : 'text-slate-500'}`}
                                    >
                                        Semua Sub Kegiatan
                                    </div>
                                    {filteredSubOptions.length > 0 ? (
                                        filteredSubOptions.map((sub) => (
                                            <div
                                                key={sub.id}
                                                onClick={() => {
                                                    setSelectedSub(sub.id.toString());
                                                    setIsSubDropdownOpen(false);
                                                    setSubSearchTerm("");
                                                }}
                                                className={`px-4 py-2 text-xs cursor-pointer transition-colors hover:bg-slate-50 ${selectedSub === sub.id.toString() ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600'}`}
                                            >
                                                <div className="font-bold text-[10px] text-indigo-400 uppercase">{sub.kodeKegiatan}</div>
                                                <div className="truncate">{sub.nama}</div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="px-4 py-3 text-xs text-slate-400 text-center">Data tidak ditemukan</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Start Date */}
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="date"
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-transparent focus:border-indigo-500 rounded-xl text-sm outline-none"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>

                    {/* End Date */}
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="date"
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-transparent focus:border-indigo-500 rounded-xl text-sm outline-none"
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
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                    filterType === t
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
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
                            className="text-xs font-bold text-red-500 flex items-center gap-1 hover:underline"
                        >
                            <X className="w-3 h-3" /> Reset Filter
                        </button>
                    )}
                </div>
            </div>

            {/* Table (Isinya tetap sama) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-200">
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Waktu</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Sub Kegiatan</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Keterangan</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Jumlah</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr><td colSpan={4} className="p-10 text-center animate-pulse text-slate-400">Sedang menyinkronkan data...</td></tr>
                        ) : filteredLogs.length > 0 ? (
                            filteredLogs.map((log) => (
                                <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-semibold">{format(new Date(log.createdAt), "dd MMM yyyy", { locale: localeId })}</div>
                                        <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{format(new Date(log.createdAt), "HH:mm")} WIB</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="text-xs font-bold text-indigo-600 mb-0.5">{log.subKegiatan.kodeKegiatan}</div>
                                        <div className="text-sm text-slate-600 line-clamp-1">{log.subKegiatan.nama}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="text-sm font-medium text-slate-700">{log.keterangan}</div>
                                        {log.pengajuan && (
                                            <div className="mt-1 flex items-center gap-1.5">
                                                    <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200 flex items-center gap-1">
                                                        <FileText className="w-3 h-3" /> {log.pengajuan.noSuratTugas}
                                                    </span>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className={`flex items-center justify-end gap-1.5 font-bold ${log.tipe === 'PENAMBAHAN' ? 'text-emerald-600' : 'text-red-600'}`}>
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