"use client";
import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, ChevronLeft, ChevronRight, MapPin, Phone, Globe } from 'lucide-react';
import { BarisKerangka } from "@/components/Kerangka";
import ModalOPD from '@/components/ModalOPD';
import Swal from 'sweetalert2';
import { useRouter } from 'next/navigation';
import { ambil, kosongkanCache } from '@/lib/ambil';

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
    const router = useRouter();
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
            setData(await ambil<PerangkatDaerah[]>('/api/master/perangkat-daerah'));
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    // Sesudah menyimpan, halaman lain yang tersimpan di cache juga harus baru
    const muatUlang = () => { kosongkanCache(); router.refresh(); fetchData(); };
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
                muatUlang();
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
                    muatUlang();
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
                    <h1 className="text-xl font-bold text-slate-900">Perangkat Daerah</h1>
                    <p className="text-sm text-slate-600">Kelola master data organisasi ({filteredData.length} total)</p>
                </div>
                <button onClick={() => handleOpenModal()} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-600 text-white rounded-md hover:bg-brand-700 transition-colors font-bold text-sm">
                    <Plus className="w-5 h-5" /> Tambah OPD
                </button>
            </div>

            <div className="bg-white rounded-lg  overflow-hidden">
                <div className="p-4 bg-slate-50/50 border-b border-slate-100">
                    <div className="relative max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                        <input
                            type="text" placeholder="Cari nama atau alamat..." aria-label="Cari nama atau alamat"
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-brand-500/20 transition-colors"
                            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                        <tr className="bg-slate-100 text-xs font-semibold text-slate-700">
                            <th scope="col" className="px-6 py-3 w-16 text-center">No</th>
                            <th scope="col" className="px-6 py-3">Informasi Perangkat Daerah</th>
                            <th scope="col" className="px-6 py-3 text-center">Kontak & Web</th>
                            <th scope="col" className="px-6 py-3 text-center">Statistik</th>
                            <th scope="col" className="px-6 py-3 text-right">Aksi</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <BarisKerangka kolom={5} />
                        ) : currentItems.length > 0 ? (
                            currentItems.map((item, idx) => (
                                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group text-sm">
                                    <td className="px-6 py-4 text-center text-slate-600 font-medium">
                                        {indexOfFirstItem + idx + 1}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-bold text-slate-700 mb-1">{item.nama}</div>
                                        {item.alamat && (
                                            <div className="flex items-start gap-1 text-xs text-slate-600 max-w-xs leading-relaxed">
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
                                                <div className="flex items-center gap-2 text-xs text-brand-600 font-medium">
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
                                            <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-xs font-bold border border-blue-100">
                                                {item._count.bidang} Bidang
                                            </span>
                                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-xs font-bold border border-emerald-100">
                                                {item._count.pegawai} Pegawai
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-1">
                                            <button onClick={() => handleOpenModal(item)} aria-label="Edit" className="inline-flex size-11 items-center justify-center text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                                            <button onClick={() => handleDelete(item.id)} aria-label="Hapus" className="inline-flex size-11 items-center justify-center text-slate-700 hover:text-red-700 hover:bg-slate-100 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan={5} className="py-10 text-center text-slate-600 ">Data tidak ditemukan</td></tr>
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
                                        className={`size-11 text-xs font-bold rounded-lg transition-colors ${currentPage === i + 1 ? 'bg-brand-600 text-white shadow-md' : 'text-slate-600 hover:bg-white border border-transparent hover:border-slate-200'}`}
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