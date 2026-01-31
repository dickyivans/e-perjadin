"use client";
import React, { useState, useEffect, useRef } from 'react';
import {
    Plus,
    Search,
    Edit2,
    Trash2,
    Loader2,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    ChevronDown,
    Check,
    X
} from 'lucide-react';
import ModalPegawai from '@/components/ModalPegawai';
import Swal from 'sweetalert2';

interface PerangkatDaerah {
    id: number;
    nama: string;
}

interface Bidang {
    id: number;
    nama: string;
    perangkatDaerahId: number;
}

interface Pegawai {
    nip: string;
    nama: string;
    jabatan: string;
    pangkatGol: string;
    role: string;
    perangkatDaerahId: number;
    perangkatDaerah: PerangkatDaerah;
    bidangId?: number | null;
    bidang?: Bidang | null;
}

export default function PegawaiPage() {
    const [data, setData] = useState<Pegawai[]>([]);
    const [pdList, setPdList] = useState<PerangkatDaerah[]>([]);
    const [bidangList, setBidangList] = useState<Bidang[]>([]);
    const [loading, setLoading] = useState(true);

    const [searchTerm, setSearchTerm] = useState("");
    const [filterPD, setFilterPD] = useState("");
    const [pdSearchInput, setPdSearchInput] = useState("");
    const [isPdDropdownOpen, setIsPdDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedData, setSelectedData] = useState<Pegawai | null>(null);
    const [modalLoading, setModalLoading] = useState(false);

    const Toast = Swal.mixin({
        toast: true, position: "top-end", showConfirmButton: false, timer: 2500, timerProgressBar: true,
    });

    // Fungsi untuk mendapatkan Inisial Nama
    const getInitials = (name: string) => {
        if (!name) return "";
        const parts = name.trim().split(" ");
        if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsPdDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [resPeg, resPd, resBid] = await Promise.all([
                fetch('/api/master/pegawai'),
                fetch('/api/master/perangkat-daerah'),
                fetch('/api/master/bidang')
            ]);
            setData(await resPeg.json());
            setPdList(await resPd.json());
            setBidangList(await resBid.json());
        } catch (error) { console.error(error); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, []);

    const filteredPdList = pdList.filter(pd =>
        pd.nama.toLowerCase().includes(pdSearchInput.toLowerCase())
    );

    const selectedPdName = pdList.find(pd => pd.id.toString() === filterPD)?.nama;

    const filteredData = data.filter(item => {
        const matchesSearch = item.nama.toLowerCase().includes(searchTerm.toLowerCase()) || item.nip.includes(searchTerm);
        const matchesPD = filterPD === "" || item.perangkatDaerahId.toString() === filterPD;
        return matchesSearch && matchesPD;
    });

    const indexOfLastItem = currentPage * itemsPerPage;
    const currentItems = filteredData.slice(indexOfLastItem - itemsPerPage, indexOfLastItem);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    const handleSubmit = async (formData: Partial<Pegawai>) => {
        setModalLoading(true);

        const nip = selectedData?.nip || (formData as Pegawai).nip;
        const url = selectedData ? `/api/master/pegawai/${nip}` : '/api/master/pegawai';
        const method = selectedData ? 'PATCH' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                body: JSON.stringify(formData),
                headers: { 'Content-Type': 'application/json' }
            });

            if (res.ok) {
                setIsModalOpen(false);
                fetchData();
                Toast.fire({ icon: "success", title: "Data pegawai berhasil disimpan" });
            } else {
                const err = await res.json();
                Swal.fire("Gagal", err.error || "Terjadi kesalahan", "error");
            }
        } catch (err) {
            Swal.fire("Error", "Koneksi gagal", "error");
        } finally {
            setModalLoading(false);
        }
    };

    const handleDelete = async (nip: string) => {
        const result = await Swal.fire({
            title: "Hapus Pegawai?",
            text: "Data yang dihapus tidak dapat dikembalikan!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444",
            confirmButtonText: "Ya, hapus!",
            reverseButtons: true
        });
        if (result.isConfirmed) {
            try {
                const res = await fetch(`/api/master/pegawai/${nip}`, { method: 'DELETE' });
                if (res.ok) {
                    fetchData();
                    Toast.fire({ icon: "success", title: "Pegawai dihapus" });
                }
            } catch (err) { Swal.fire("Error", "Gagal menghapus", "error"); }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Data Pegawai</h1>
                    <p className="text-sm text-slate-500 font-medium">Manajemen data personalia dan akun sistem.</p>
                </div>
                <button onClick={() => { setSelectedData(null); setIsModalOpen(true); }} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95">
                    <Plus className="w-5 h-5" /> Tambah Pegawai
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-50/50 border-b flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input type="text" placeholder="Cari NIP atau Nama..." className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 outline-none bg-white transition-all" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>

                    <div className="relative w-full md:w-72" ref={dropdownRef}>
                        <button onClick={() => setIsPdDropdownOpen(!isPdDropdownOpen)} className="w-full flex items-center justify-between px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all outline-none focus:ring-2 focus:ring-indigo-500/20">
                            <span className="truncate">{selectedPdName || "Semua Perangkat Daerah"}</span>
                            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isPdDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isPdDropdownOpen && (
                            <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                                <div className="p-2 border-b bg-slate-50">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                                        <input type="text" className="w-full pl-8 pr-8 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20" placeholder="Cari unit kerja..." value={pdSearchInput} onChange={(e) => setPdSearchInput(e.target.value)} autoFocus />
                                    </div>
                                </div>
                                <div className="max-h-60 overflow-y-auto p-1">
                                    <button onClick={() => { setFilterPD(""); setIsPdDropdownOpen(false); }} className="w-full flex items-center px-3 py-2 text-xs rounded-lg hover:bg-slate-50 transition-colors text-slate-600 font-medium">
                                        <div className="w-4 mr-2">{filterPD === "" && <Check className="w-3.5 h-3.5 text-indigo-600" />}</div> Semua PD
                                    </button>
                                    <div className="h-px bg-slate-100 my-1" />
                                    {filteredPdList.map((pd) => (
                                        <button key={pd.id} onClick={() => { setFilterPD(pd.id.toString()); setIsPdDropdownOpen(false); }} className="w-full flex items-center px-3 py-2 text-xs rounded-lg hover:bg-indigo-50 transition-colors text-slate-600">
                                            <div className="w-4 mr-2">{filterPD === pd.id.toString() && <Check className="w-3.5 h-3.5 text-indigo-600" />}</div>
                                            <span className="truncate">{pd.nama}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead>
                        <tr className="bg-slate-50/50 font-bold text-slate-500 border-b text-xs tracking-wide">
                            <th className="px-6 py-4 w-16 text-center">No</th>
                            <th className="px-6 py-4">Informasi Pegawai</th>
                            <th className="px-6 py-4">Penempatan</th>
                            <th className="px-6 py-4 text-center">Role</th>
                            <th className="px-6 py-4 text-center">Aksi</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr><td colSpan={5} className="py-10 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-indigo-500" /></td></tr>
                        ) : currentItems.map((item, idx) => (
                            <tr key={item.nip} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-6 py-4 text-center text-slate-400 font-medium">{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        {/* AVATAR DENGAN INISIAL */}
                                        <div className="w-10 h-10 rounded-full bg-indigo-100 border-2 border-white shadow-sm flex items-center justify-center text-indigo-700 font-bold text-xs shrink-0">
                                            {getInitials(item.nama)}
                                        </div>
                                        <div>
                                            <div className="font-bold text-slate-800 text-sm">{item.nama}</div>
                                            <div className="text-xs text-slate-500 font-mono">NIP. {item.nip}</div>
                                            <div className="text-[10px] text-indigo-500 font-bold mt-0.5 uppercase">{item.pangkatGol}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-xs font-bold text-slate-700">{item.jabatan}</div>
                                    <div className="text-[10px] text-slate-400 font-medium">{item.perangkatDaerah.nama}</div>
                                    <div className="text-[10px] text-slate-400 italic">{item.bidang?.nama || '-'}</div>
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${item.role === 'ADMIN' ? 'bg-amber-50 text-amber-600 border border-amber-200' : item.role === 'SUPERADMIN' ? 'bg-purple-50 text-purple-600 border border-purple-200' : 'bg-slate-50 text-slate-600 border border-slate-200'}`}>
                                        {item.role === 'SUPERADMIN' && <ShieldCheck className="w-3 h-3" />}
                                        {item.role}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <div className="flex justify-center gap-1">
                                        <button onClick={() => { setSelectedData(item); setIsModalOpen(true); }} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"><Edit2 className="w-4 h-4" /></button>
                                        <button onClick={() => handleDelete(item.nip)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>

                {!loading && (
                    <div className="px-6 py-4 bg-slate-50/50 border-t flex items-center justify-between">
                        <p className="text-sm text-slate-500 font-medium">Menampilkan {indexOfLastItem - itemsPerPage + 1} - {Math.min(indexOfLastItem, filteredData.length)} dari {filteredData.length} pegawai</p>
                        <div className="flex gap-2">
                            <button onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1} className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-all bg-white"><ChevronLeft className="w-4 h-4" /></button>
                            <button onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages} className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-all bg-white"><ChevronRight className="w-4 h-4" /></button>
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