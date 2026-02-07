"use client";
import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Loader2, ChevronLeft, ChevronRight, MapPin, Phone, Globe } from 'lucide-react';
import ModalOPD from '@/components/ModalOPD';
import Swal from 'sweetalert2';

interface PerangkatDaerah {
    id: number;
    nama: string;
    alamat?: string;
    kodepos?: string;
    telp?: string;
    faks?: string;
    website?: string;
    email?: string;
    _count: { bidang: number, pegawai: number }
}

export default function PerangkatDaerahPage() {
    const [data, setData] = useState<PerangkatDaerah[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedData, setSelectedData] = useState<PerangkatDaerah | null>(null);
    const [modalLoading, setModalLoading] = useState(false);

    const Toast = Swal.mixin({
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/master/perangkat-daerah');
            const result = await res.json();
            setData(result);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);
    useEffect(() => { setCurrentPage(1); }, [searchTerm]);

    const handleOpenModal = (item: PerangkatDaerah | null = null) => {
        setSelectedData(item);
        setIsModalOpen(true);
    };

    const filteredData = data.filter(item =>
        item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.alamat?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    const handleSubmit = async (formData: any) => {
        setModalLoading(true);
        const url = selectedData ? `/api/master/perangkat-daerah/${selectedData.id}` : '/api/master/perangkat-daerah';
        const method = selectedData ? 'PATCH' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                body: JSON.stringify(formData),
                headers: { 'Content-Type': 'application/json' }
            });
            const result = await res.json();
            if (res.ok) {
                setIsModalOpen(false);
                fetchData();
                Toast.fire({ icon: "success", title: selectedData ? "Data diperbarui" : "Data ditambahkan" });
            } else {
                Swal.fire({ icon: "error", title: "Gagal", text: result.error || "Gagal menyimpan data" });
            }
        } catch (err) {
            Swal.fire("Error", "Gagal terhubung ke server", "error");
        } finally {
            setModalLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        const result = await Swal.fire({
            title: "Hapus data?",
            text: "Data yang dihapus tidak dapat dikembalikan!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444",
            confirmButtonText: "Ya, hapus!",
            reverseButtons: true
        });

        if (result.isConfirmed) {
            try {
                const res = await fetch(`/api/master/perangkat-daerah/${id}`, { method: 'DELETE' });
                if (res.ok) {
                    fetchData();
                    Toast.fire({ icon: "success", title: "Data dihapus" });
                } else {
                    const err = await res.json();
                    Swal.fire("Gagal", err.error || "Gagal menghapus", "error");
                }
            } catch (error) {
                Swal.fire("Error", "Gagal terhubung", "error");
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Perangkat Daerah</h1>
                    <p className="text-sm text-slate-500">Kelola master data organisasi ({filteredData.length} total)</p>
                </div>
                <button onClick={() => handleOpenModal()} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20 font-bold text-sm">
                    <Plus className="w-5 h-5" /> Tambah OPD
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-50/50 border-b border-slate-100">
                    <div className="relative max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text" placeholder="Cari nama atau alamat..."
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                        <tr className="bg-slate-50/50 text-xs font-bold text-slate-500 tracking-widest border-b">
                            <th className="px-6 py-4 w-16 text-center">No</th>
                            <th className="px-6 py-4">Informasi Perangkat Daerah</th>
                            <th className="px-6 py-4 text-center">Kontak & Web</th>
                            <th className="px-6 py-4 text-center">Statistik</th>
                            <th className="px-6 py-4 text-right">Aksi</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr><td colSpan={5} className="py-10 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-indigo-500" /></td></tr>
                        ) : currentItems.length > 0 ? (
                            currentItems.map((item, idx) => (
                                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group text-sm">
                                    <td className="px-6 py-4 text-center text-slate-400 font-medium">
                                        {indexOfFirstItem + idx + 1}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-bold text-slate-700 mb-1">{item.nama}</div>
                                        {item.alamat && (
                                            <div className="flex items-start gap-1 text-xs text-slate-500 max-w-xs leading-relaxed">
                                                <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                                <span>{item.alamat} {item.kodepos && `(${item.kodepos})`}</span>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="space-y-1">
                                            {item.telp && (
                                                <div className="flex items-center gap-2 text-xs text-slate-600">
                                                    <Phone className="w-3 h-3" /> {item.telp}
                                                </div>
                                            )}
                                            {item.website && (
                                                <div className="flex items-center gap-2 text-xs text-indigo-600 font-medium">
                                                    <Globe className="w-3 h-3" />
                                                    <a href={item.website.startsWith('http') ? item.website : `https://${item.website}`} target="_blank" rel="noreferrer" className="hover:underline">
                                                        Visit Web
                                                    </a>
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col items-center gap-1">
                                            <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px] font-bold border border-blue-100">
                                                {item._count.bidang} Bidang
                                            </span>
                                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded text-[10px] font-bold border border-emerald-100">
                                                {item._count.pegawai} Pegawai
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-1">
                                            <button onClick={() => handleOpenModal(item)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"><Edit2 className="w-4 h-4" /></button>
                                            <button onClick={() => handleDelete(item.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan={5} className="py-10 text-center text-slate-400 italic">Data tidak ditemukan</td></tr>
                        )}
                        </tbody>
                    </table>
                </div>

                {!loading && filteredData.length > 0 && (
                    <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                        <p className="text-xs text-slate-500 font-medium">
                            Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredData.length)} dari {filteredData.length} data
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-all"
                            >
                                <ChevronLeft className="w-4 h-4 text-slate-600" />
                            </button>
                            <div className="flex items-center gap-1">
                                {[...Array(totalPages)].map((_, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setCurrentPage(i + 1)}
                                        className={`w-8 h-8 text-xs font-bold rounded-lg transition-all ${currentPage === i + 1 ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-white border border-transparent hover:border-slate-200'}`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="p-2 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-all"
                            >
                                <ChevronRight className="w-4 h-4 text-slate-600" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <ModalOPD
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleSubmit}
                initialData={selectedData}
                loading={modalLoading}
            />
        </div>
    );
}