"use client";
import React, { useState, useEffect, useRef } from 'react';
import {
    Plus,
    FileUp,
    Search,
    Edit2,
    Trash2,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    ChevronDown,
    Check,
    X,
    User,
    ShieldAlert,
    LayoutDashboard,
    Building2,
    Wallet
} from 'lucide-react';
import { BarisKerangka } from "@/components/Kerangka";
import ModalPegawai from '@/components/ModalPegawai';
import Swal from 'sweetalert2';
import { useRouter } from 'next/navigation';
import { ambil, kosongkanCache } from '@/lib/ambil';
import Link from 'next/link';

interface PerangkatDaerah { id: number; nama: string; }
interface Bidang { id: number; nama: string; perangkatDaerahId: number; }
interface Pegawai {
    nip: string;
    nama: string;
    jabatan: string;
    dataJabatan?: { jenis: string | null; eselon: string | null };
    pangkatGol: string;
    role: string;
    perangkatDaerahId: number;
    perangkatDaerah: PerangkatDaerah;
    bidangId?: number | null;
    bidang?: Bidang | null;
}

export default function PegawaiPage() {
    const router = useRouter();
    const [data, setData] = useState<Pegawai[]>([]);
    const [pdList, setPdList] = useState<PerangkatDaerah[]>([]);
    const [bidangList, setBidangList] = useState<Bidang[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterPD, setFilterPD] = useState("");
    const [pdSearchInput, setPdSearchInput] = useState("");
    const [isPdDropdownOpen, setIsPdDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedData, setSelectedData] = useState<Pegawai | null>(null);
    const [modalLoading, setModalLoading] = useState(false);

    const Toast = Swal.mixin({
        toast: true, position: "top-end", showConfirmButton: false, timer: 2500, timerProgressBar: true,
    });

    const getInitials = (name: string) => {
        if (!name) return "";
        const parts = name.trim().split(" ");
        return parts.length === 1 ? parts[0].substring(0, 2).toUpperCase() : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const getRoleBadge = (role: string) => {
        switch (role) {
            case 'SUPERADMIN':
                return { color: "bg-rose-50 text-rose-600 border-rose-200", icon: <ShieldAlert className="w-3 h-3" />, label: "SUPER ADMIN" };
            case 'ADMIN_DINAS':
                return { color: "bg-brand-50 text-brand-600 border-brand-200", icon: <Building2 className="w-3 h-3" />, label: "ADMIN DINAS" };
            case 'ADMIN_BIDANG':
                return { color: "bg-amber-50 text-amber-800 border-amber-200", icon: <LayoutDashboard className="w-3 h-3" />, label: "ADMIN BIDANG" };
            case 'BENDAHARA_DINAS':
                return { color: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: <Wallet className="w-3 h-3" />, label: "BENDAHARA" };
            default:
                return { color: "bg-slate-50 text-slate-600 border-slate-200", icon: <User className="w-3 h-3" />, label: "USER" };
        }
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setIsPdDropdownOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [pegawai, pd, bidang] = await Promise.all([
                ambil<Pegawai[]>('/api/master/pegawai'),
                ambil<PerangkatDaerah[]>('/api/master/perangkat-daerah'),
                ambil<Bidang[]>('/api/master/bidang')
            ]);
            setData(pegawai);
            setPdList(pd);
            setBidangList(bidang);
        } catch (error) { console.error(error); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, []);

    // Sesudah menyimpan, halaman lain yang tersimpan di cache juga harus baru
    const muatUlang = () => { kosongkanCache(); router.refresh(); fetchData(); };

    const filteredData = data.filter(item => {
        const matchesSearch = item.nama.toLowerCase().includes(searchTerm.toLowerCase()) || item.nip.includes(searchTerm);
        const matchesPD = filterPD === "" || item.perangkatDaerahId.toString() === filterPD;
        return matchesSearch && matchesPD;
    });

    // Kalkulasi Pagination yang diperbaiki
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    const handleSubmit = async (formData: { nip: string; nama: string; jabatan: string; pangkatGol: string; password?: string; role: string; perangkatDaerahId: string; bidangId: string }) => {
        setModalLoading(true);
        const nip = selectedData?.nip || formData.nip;
        const url = selectedData ? `/api/master/pegawai/${nip}` : '/api/master/pegawai';
        try {
            const res = await fetch(url, {
                method: selectedData ? 'PATCH' : 'POST',
                body: JSON.stringify(formData),
                headers: { 'Content-Type': 'application/json' }
            });
            if (res.ok) {
                setIsModalOpen(false);
                muatUlang();
                Toast.fire({ icon: "success", title: "Berhasil menyimpan data" });
            } else {
                const err = await res.json();
                Swal.fire("Gagal", err.error || "Terjadi kesalahan", "error");
            }
        } catch (err) { Swal.fire("Error", "Koneksi gagal", "error"); }
        finally { setModalLoading(false); }
    };

    const handleDelete = async (nip: string) => {
        const result = await Swal.fire({
            title: "Hapus Pegawai?",
            text: "Data permanen akan dihapus dari sistem!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444",
            confirmButtonText: "Ya, hapus!",
        });
        if (result.isConfirmed) {
            try {
                const res = await fetch(`/api/master/pegawai/${nip}`, { method: 'DELETE' });
                if (res.ok) { muatUlang(); Toast.fire({ icon: "success", title: "Data dihapus" }); }
            } catch (err) { Swal.fire("Error", "Gagal menghapus", "error"); }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Master Pegawai</h1>
                    <p className="text-sm text-slate-600 font-medium">Pengelolaan akses personil dan unit kerja.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                <Link href="/dashboard/master/pegawai/impor" prefetch={false} className="flex items-center justify-center gap-2 px-5 py-3 bg-white border border-slate-300 text-slate-700 rounded-md font-bold text-sm hover:bg-slate-100 transition-colors">
                    <FileUp className="w-5 h-5" aria-hidden="true" /> Impor SIPEDAS
                </Link>
                <button onClick={() => { setSelectedData(null); setIsModalOpen(true); }} className="flex items-center justify-center gap-2 px-5 py-3 bg-brand-600 text-white rounded-lg font-bold text-sm hover:bg-brand-700 transition-colors">
                    <Plus className="w-5 h-5" /> Tambah Personil
                </button>
                </div>
            </div>

            <div className="bg-white rounded-lg  overflow-hidden">
                {/* FILTER BAR */}
                <div className="p-5 bg-slate-50/50 border-b flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-600" />
                        <input type="text" placeholder="Cari NIP atau Nama..." aria-label="Cari NIP atau Nama" className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-lg text-sm focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 outline-none transition-colors" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>

                    <div className="relative w-full md:w-80" ref={dropdownRef}>
                        <button onClick={() => setIsPdDropdownOpen(!isPdDropdownOpen)} className="w-full flex items-center justify-between px-5 py-3 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 hover:border-brand-500 transition-colors">
                            <span className="truncate">{pdList.find(pd => pd.id.toString() === filterPD)?.nama || "Semua Satuan Kerja"}</span>
                            <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${isPdDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isPdDropdownOpen && (
                            <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden animate-in slide-in-from-top-2">
                                <div className="p-3 border-b"><input className="w-full px-4 py-2 text-xs bg-slate-50 rounded-md outline-none" placeholder="Cari PD..." aria-label="Cari PD" value={pdSearchInput} onChange={(e) => setPdSearchInput(e.target.value)} autoFocus /></div>
                                <div className="max-h-60 overflow-y-auto p-2">
                                    <button onClick={() => { setFilterPD(""); setIsPdDropdownOpen(false); }} className="w-full flex items-center px-4 py-2.5 text-xs rounded-md hover:bg-slate-100 text-slate-600 font-bold">Semua Perangkat Daerah</button>
                                    {pdList.filter(pd => pd.nama.toLowerCase().includes(pdSearchInput.toLowerCase())).map((pd) => (
                                        <button key={pd.id} onClick={() => { setFilterPD(pd.id.toString()); setIsPdDropdownOpen(false); }} className="w-full flex items-center px-4 py-2.5 text-xs rounded-md hover:bg-brand-50 text-slate-600 text-left">
                                            {pd.nama}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* TABLE */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-100 text-xs font-semibold text-slate-700">
                                <th scope="col" className="px-6 py-3 text-center w-20">No</th>
                                <th scope="col" className="px-6 py-3">Pegawai & Identitas</th>
                                <th scope="col" className="px-6 py-3">Jabatan & Penempatan</th>
                                <th scope="col" className="px-6 py-3 text-center">Level Akses</th>
                                <th scope="col" className="px-6 py-3 text-center">Opsi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <BarisKerangka kolom={5} />
                            ) : currentItems.length === 0 ? (
                                <tr><td colSpan={5} className="py-20 text-center text-slate-600 text-sm">Tidak ada data ditemukan</td></tr>
                            ) : currentItems.map((item, idx) => {
                                const roleStyle = getRoleBadge(item.role);
                                return (
                                    <tr key={item.nip} className="group hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 text-center text-slate-600 font-mono text-xs">{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 font-bold text-sm shadow-sm border border-white shrink-0">
                                                    {getInitials(item.nama)}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-800 text-sm leading-tight">{item.nama}</div>
                                                    <div className="text-xs text-slate-600 font-medium mt-1">NIP. {item.nip}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-xs font-bold text-slate-700">{item.jabatan}</div>
                                            {item.dataJabatan?.jenis && <div className="text-xs text-slate-600 mt-0.5">{item.dataJabatan.jenis}{item.dataJabatan.eselon && `, eselon ${item.dataJabatan.eselon}`}</div>}
                                            <div className="text-xs text-slate-600 font-bold mt-1 flex items-center gap-1">
                                                <Building2 className="w-3 h-3 shrink-0" /> <span className="truncate">{item.perangkatDaerah.nama}</span>
                                            </div>
                                            {item.bidang && <div className="text-xs text-brand-700 mt-0.5">• {item.bidang.nama}</div>}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-bold transition-colors ${roleStyle.color}`}>
                                                {roleStyle.icon}
                                                {roleStyle.label}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {/* PERBAIKAN: Tombol aksi yang muncul saat hover baris (tr) */}
                                            <div className="flex justify-center gap-1 transition-colors duration-200">
                                                <button onClick={() => { setSelectedData(item); setIsModalOpen(true); }} aria-label="Edit" className="inline-flex size-11 items-center justify-center text-slate-600 hover:text-brand-600 hover:bg-white hover:shadow-md rounded-md transition-colors border border-transparent hover:border-slate-100">
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => handleDelete(item.nip)} aria-label="Hapus" className="inline-flex size-11 items-center justify-center text-slate-600 hover:text-rose-600 hover:bg-white hover:shadow-md rounded-md transition-colors border border-transparent hover:border-slate-100">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* PAGINATION: Dengan nomor halaman */}
                {!loading && (
                    <div className="px-8 py-5 bg-white border-t border-slate-50 flex items-center justify-between">
                        <div className="text-xs font-bold text-slate-600 ">
                            DATA <span className="text-slate-900">{filteredData.length > 0 ? indexOfFirstItem + 1 : 0}</span> - <span className="text-slate-900">{Math.min(indexOfLastItem, filteredData.length)}</span> DARI <span className="text-slate-900">{filteredData.length}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                                disabled={currentPage === 1}
                                aria-label="Halaman sebelumnya" className="inline-flex size-11 items-center justify-center border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors bg-white shadow-sm"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>

                            {/* Nomor Halaman */}
                            <div className="flex gap-1">
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                                    // Tampilkan halaman pertama, terakhir, current, dan 1 halaman sebelum/sesudah current
                                    const showPage = pageNum === 1 ||
                                        pageNum === totalPages ||
                                        (pageNum >= currentPage - 1 && pageNum <= currentPage + 1);

                                    // Tampilkan ellipsis
                                    const showEllipsisBefore = pageNum === currentPage - 2 && currentPage > 3;
                                    const showEllipsisAfter = pageNum === currentPage + 2 && currentPage < totalPages - 2;

                                    if (showEllipsisBefore || showEllipsisAfter) {
                                        return <span key={pageNum} className="px-2 text-slate-600">...</span>;
                                    }

                                    if (!showPage) return null;

                                    return (
                                        <button
                                            key={pageNum}
                                            onClick={() => setCurrentPage(pageNum)}
                                            className={`min-w-11 h-11 px-3 rounded-md text-xs font-bold transition-colors ${currentPage === pageNum
                                                    ? 'bg-brand-600 text-white '
                                                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                                                }`}
                                        >
                                            {pageNum}
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                                disabled={currentPage === totalPages || totalPages === 0}
                                aria-label="Halaman berikutnya" className="inline-flex size-11 items-center justify-center border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors bg-white shadow-sm"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <ModalPegawai
                key={isModalOpen ? (selectedData?.nip || 'new') : 'closed'}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleSubmit}
                initialData={selectedData}
                pdList={pdList}
                bidangList={bidangList}
                loading={modalLoading}
            />
        </div>
    );
}