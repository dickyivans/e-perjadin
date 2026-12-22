"use client";
import React, { useState, useEffect, useRef } from 'react';
import { Plus, Search, Edit2, Trash2, ChevronLeft, ChevronRight, Filter, ChevronDown, X } from 'lucide-react';
import { BarisKerangka } from "@/components/Kerangka";
import ModalBidang from '@/components/ModalBidang';
import Swal from 'sweetalert2';
import { useRouter } from 'next/navigation';
import { ambil, kosongkanCache } from '@/lib/ambil';

interface PerangkatDaerah { id: number; nama: string }
interface Bidang { id: number; nama: string; perangkatDaerahId: number; kodeSurat?: string; perangkatDaerah: PerangkatDaerah; _count: { subKegiatan: number; } }

export default function BidangPage() {
    const router = useRouter();
    const [data, setData] = useState<Bidang[]>([]);
    const [pdList, setPdList] = useState<PerangkatDaerah[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    // State untuk Filter Perangkat Daerah (Searchable)
    const [filterPD, setFilterPD] = useState("");
    const [pdSearchTerm, setPdSearchTerm] = useState("");
    const [isPdDropdownOpen, setIsPdDropdownOpen] = useState(false);
    const pdDropdownRef = useRef<HTMLDivElement>(null);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedData, setSelectedData] = useState<Bidang | null>(null);
    const [modalLoading, setModalLoading] = useState(false);

    const Toast = Swal.mixin({
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 2500,
        timerProgressBar: true,
    });

    // Close dropdown saat klik di luar
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (pdDropdownRef.current && !pdDropdownRef.current.contains(event.target as Node)) {
                setIsPdDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [bidang, pd] = await Promise.all([
                ambil<Bidang[]>('/api/master/bidang'),
                ambil<PerangkatDaerah[]>('/api/master/perangkat-daerah')
            ]);
            setData(bidang);
            setPdList(pd);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    // Sesudah menyimpan, halaman lain yang tersimpan di cache juga harus baru
    const muatUlang = () => { kosongkanCache(); router.refresh(); fetchData(); };

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterPD]);

    // Logic Filter PD Search
    const filteredPdOptions = pdList.filter(pd =>
        pd.nama.toLowerCase().includes(pdSearchTerm.toLowerCase())
    );

    const selectedPdLabel = pdList.find(pd => pd.id.toString() === filterPD)?.nama || "Semua Perangkat Daerah";

    const filteredData = data.filter(item => {
        const matchesSearch = item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.perangkatDaerah.nama.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesPD = filterPD === "" || item.perangkatDaerahId.toString() === filterPD;

        return matchesSearch && matchesPD;
    });

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    const handleSubmit = async (formData: { nama: string, perangkatDaerahId: string, kodeSurat: string }) => {
        setModalLoading(true);
        const url = selectedData ? `/api/master/bidang/${selectedData.id}` : '/api/master/bidang';
        const method = selectedData ? 'PATCH' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                body: JSON.stringify(formData),
                headers: { 'Content-Type': 'application/json' }
            });

            if (res.ok) {
                setIsModalOpen(false);
                muatUlang();
                Toast.fire({ icon: "success", title: "Data berhasil disimpan" });
            } else {
                const err = await res.json();
                Swal.fire("Gagal", err.error, "error");
            }
        } catch (err) {
            Swal.fire("Error", "Gagal terhubung", "error");
        } finally {
            setModalLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        const result = await Swal.fire({
            title: "Hapus Bidang?",
            text: "Data ini mungkin terkait dengan pegawai!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444",
            confirmButtonText: "Ya, hapus!",
            reverseButtons: true
        });

        if (result.isConfirmed) {
            const res = await fetch(`/api/master/bidang/${id}`, { method: 'DELETE' });
            if (res.ok) {
                muatUlang();
                Toast.fire({ icon: "success", title: "Data dihapus" });
            } else {
                Swal.fire("Gagal", "Data masih digunakan", "error");
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Data Bidang</h1>
                    <p className="text-sm text-slate-600">Manajemen unit kerja di bawah Perangkat Daerah.</p>
                </div>
                <button onClick={() => { setSelectedData(null); setIsModalOpen(true); }} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-600 text-white rounded-md hover:bg-brand-700 transition-colors font-bold text-sm">
                    <Plus className="w-5 h-5" /> Tambah Bidang
                </button>
            </div>

            <div className="bg-white rounded-lg  overflow-hidden">
                <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                        <input
                            type="text" placeholder="Cari nama bidang..." aria-label="Cari nama bidang"
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-brand-500/20 transition-colors"
                            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="relative min-w-[280px]" ref={pdDropdownRef}>
                        <button
                            type="button"
                            onClick={() => setIsPdDropdownOpen(!isPdDropdownOpen)}
                            className="w-full px-4 py-2 bg-white border border-slate-200 rounded-md text-sm flex items-center justify-between cursor-pointer hover:border-slate-300 transition-colors"
                        >
                            <div className="flex items-center gap-2 overflow-hidden">
                                <Filter className="w-4 h-4 text-slate-600 flex-shrink-0" />
                                <span className="truncate text-slate-700 font-medium">
                                    {selectedPdLabel}
                                </span>
                            </div>
                            <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${isPdDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {isPdDropdownOpen && (
                            <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                                <div className="p-2 border-b bg-slate-50">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                                        <input
                                            type="text"
                                            className="w-full pl-8 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-brand-500"
                                            placeholder="Cari perangkat daerah..." aria-label="Cari perangkat daerah"
                                            value={pdSearchTerm}
                                            onChange={(e) => setPdSearchTerm(e.target.value)}
                                            autoFocus
                                        />
                                    </div>
                                </div>
                                <div className="max-h-60 overflow-y-auto">
                                    <button
                                        type="button"
                                        onClick={() => { setFilterPD(""); setIsPdDropdownOpen(false); setPdSearchTerm(""); }}
                                        className={`w-full text-left px-4 py-2 text-xs cursor-pointer hover:bg-slate-50 border-b border-slate-50 font-bold ${filterPD === "" ? 'text-brand-600 bg-brand-50/50' : 'text-slate-600'}`}
                                    >
                                        Semua Perangkat Daerah
                                    </button>
                                    {filteredPdOptions.length > 0 ? (
                                        filteredPdOptions.map((pd) => (
                                            <button
                                                type="button"
                                                key={pd.id}
                                                onClick={() => {
                                                    setFilterPD(pd.id.toString());
                                                    setIsPdDropdownOpen(false);
                                                    setPdSearchTerm("");
                                                }}
                                                className={`w-full text-left px-4 py-2 text-xs cursor-pointer transition-colors hover:bg-slate-50 ${filterPD === pd.id.toString() ? 'bg-brand-50 text-brand-600 font-bold' : 'text-slate-600'}`}
                                            >
                                                {pd.nama}
                                            </button>
                                        ))
                                    ) : (
                                        <div className="px-4 py-3 text-xs text-slate-600 text-center">Data tidak ditemukan</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                        <tr className="bg-slate-100 text-xs font-semibold text-slate-700">
                            <th scope="col" className="px-6 py-3 w-16 text-center">No</th>
                            <th scope="col" className="px-6 py-3">Nama Bidang</th>
                            <th scope="col" className="px-6 py-3 text-center">Kode Surat</th>
                            <th scope="col" className="px-6 py-3">Perangkat Daerah</th>
                            <th scope="col" className="px-6 py-3 text-center">Sub Kegiatan</th>
                            <th scope="col" className="px-6 py-3 text-right">Aksi</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <BarisKerangka kolom={6} />
                        ) : currentItems.length > 0 ? (
                            currentItems.map((item, idx) => (
                                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group text-sm">
                                    <td className="px-6 py-4 text-center text-slate-600 font-medium">{indexOfFirstItem + idx + 1}</td>
                                    <td className="px-6 py-4 font-bold text-slate-700 ">{item.nama}</td>
                                    <td className="px-6 py-4 text-center">
                                            <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-mono border border-slate-200">
                                                {item.kodeSurat || '-'}
                                            </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <div className="hidden"></div>
                                            <span className="text-slate-600 text-xs font-medium ">{item.perangkatDaerah.nama}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center text-slate-600 font-bold">{item._count.subKegiatan}</td>
                                    <td className="px-6 py-4 text-right flex justify-end gap-1">
                                        <button onClick={() => { setSelectedData(item); setIsModalOpen(true); }} aria-label="Edit" className="inline-flex size-11 items-center justify-center text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                                        <button onClick={() => handleDelete(item.id)} aria-label="Hapus" className="inline-flex size-11 items-center justify-center text-slate-700 hover:text-red-700 hover:bg-slate-100 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan={6} className="py-10 text-center text-slate-600 font-medium">Data bidang tidak ditemukan</td></tr>
                        )}
                        </tbody>
                    </table>
                </div>

                {!loading && filteredData.length > 0 && (
                    <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                        <p className="text-xs text-slate-600 font-medium">
                            Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredData.length)} dari {filteredData.length} data
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                aria-label="Halaman sebelumnya" className="inline-flex size-11 items-center justify-center border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4 text-slate-600" />
                            </button>
                            <div className="flex items-center gap-1">
                                {[...Array(totalPages)].map((_, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setCurrentPage(i + 1)}
                                        className={`size-11 text-xs font-bold rounded-lg transition-colors ${
                                            currentPage === i + 1
                                                ? 'bg-brand-600 text-white shadow-md'
                                                : 'text-slate-600 hover:bg-white border border-transparent hover:border-slate-200'
                                        }`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                aria-label="Halaman berikutnya" className="inline-flex size-11 items-center justify-center border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-colors"
                            >
                                <ChevronRight className="w-4 h-4 text-slate-600" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <ModalBidang
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleSubmit}
                initialData={selectedData}
                perangkatDaerahList={pdList}
                loading={modalLoading}
            />
        </div>
    );
}