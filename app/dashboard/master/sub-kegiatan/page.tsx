"use client";
import React, { useState, useEffect, useRef } from 'react';
import { Plus, Search, Edit2, Trash2, ChevronLeft, ChevronRight, Filter, ChevronDown, ListTree } from 'lucide-react';
import { BarisKerangka } from "@/components/Kerangka";
import ModalSubKegiatan from '@/components/ModalSubKegiatan';
import ModalRekening from '@/components/ModalRekening';
import Swal from 'sweetalert2';
import { useRouter } from 'next/navigation';
import { pilihTahun } from '@/lib/anggaran';
import { ambil, kosongkanCache } from '@/lib/ambil';

interface Bidang { id: number; nama: string; perangkatDaerahId: number; perangkatDaerah: { id: number; nama: string } }
interface SubKegiatan {
    id: number;
    nama: string;
    kodeKegiatan: string;
    paguAnggaran: number;
    paguTerpakai?: number;
    tahun: number;
    _count: { rekening: number };
    bidangId: number;
    bidang: Bidang;
}

export default function SubKegiatanPage() {
    const router = useRouter();
    const [data, setData] = useState<SubKegiatan[]>([]);
    const [bidangList, setBidangList] = useState<Bidang[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [tahunDipilih, setTahun] = useState<number>();
    const tahun = tahunDipilih ?? pilihTahun(undefined, data.map((d) => d.tahun)).tahun;
    const [rincian, setRincian] = useState<SubKegiatan | null>(null);

    const [filterBidang, setFilterBidang] = useState("");
    const [bidangSearchTerm, setBidangSearchTerm] = useState("");
    const [isBidangDropdownOpen, setIsBidangDropdownOpen] = useState(false);
    const bidangDropdownRef = useRef<HTMLDivElement>(null);

    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedData, setSelectedData] = useState<SubKegiatan | null>(null);
    const [modalLoading, setModalLoading] = useState(false);

    const Toast = Swal.mixin({
        toast: true, position: "top-end", showConfirmButton: false, timer: 2500, timerProgressBar: true,
    });

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (bidangDropdownRef.current && !bidangDropdownRef.current.contains(e.target as Node)) setIsBidangDropdownOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [sub, bidang] = await Promise.all([
                ambil<SubKegiatan[]>('/api/master/sub-kegiatan'),
                ambil<Bidang[]>('/api/master/bidang')
            ]);
            setData(sub);
            setBidangList(bidang);
        } catch (error) { console.error(error); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, []);

    // Sesudah menyimpan, halaman lain yang tersimpan di cache juga harus baru
    const muatUlang = () => { kosongkanCache(); router.refresh(); fetchData(); };
    useEffect(() => { setCurrentPage(1); }, [searchTerm, filterBidang, tahun]);

    const tahunIni = new Date().getFullYear();
    const daftarTahun = [...new Set([tahunIni, tahunIni + 1, ...data.map(d => d.tahun)])].sort();

    const filteredData = data.filter(item => {
        const matchesSearch = item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.kodeKegiatan.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesBidang = filterBidang === "" || item.bidangId.toString() === filterBidang;
        return matchesSearch && matchesBidang && item.tahun === tahun;
    });

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    const handleSubmit = async (formData: { nama: string; bidangId: string; kodeKegiatan: string; paguAnggaran: number; tahun: number }) => {
        setModalLoading(true);
        const url = selectedData ? `/api/master/sub-kegiatan/${selectedData.id}` : '/api/master/sub-kegiatan';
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
                setTahun(formData.tahun);
                muatUlang();
                Toast.fire({ icon: "success", title: "Data berhasil disimpan" });
            } else {
                Swal.fire("Gagal", result.error || "Terjadi kesalahan", "error");
            }
        } catch (err) { Swal.fire("Error", "Koneksi gagal", "error"); }
        finally { setModalLoading(false); }
    };

    const handleDelete = async (id: number) => {
        const result = await Swal.fire({
            title: "Hapus Sub Kegiatan?",
            text: "Pastikan data tidak sedang digunakan dalam pengajuan!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444",
            confirmButtonText: "Ya, hapus!",
            reverseButtons: true
        });

        if (result.isConfirmed) {
            try {
                const res = await fetch(`/api/master/sub-kegiatan/${id}`, { method: 'DELETE' });
                if (res.ok) {
                    muatUlang();
                    Toast.fire({ icon: "success", title: "Data dihapus" });
                } else {
                    Swal.fire("Gagal", "Data mungkin memiliki relasi transaksi", "error");
                }
            } catch (err) { Swal.fire("Error", "Gagal menghapus", "error"); }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Master Sub Kegiatan</h1>
                    <p className="text-sm text-slate-600 font-medium">Pengelolaan pagu dan rincian DPA per tahun anggaran.</p>
                </div>
                <button onClick={() => { setSelectedData(null); setIsModalOpen(true); }} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-600 text-white rounded-md font-bold text-sm hover:bg-brand-700 transition-colors">
                    <Plus className="w-5 h-5" /> Tambah Sub Kegiatan
                </button>
            </div>

            <div className="bg-white rounded-lg  overflow-hidden">
                <div className="p-4 bg-slate-50/50 border-b flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                        <input type="text" placeholder="Cari nama atau kode..." aria-label="Cari nama atau kode" className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-brand-500/20" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>

                    <select aria-label="Tahun anggaran" value={tahun} onChange={(e) => setTahun(Number(e.target.value))} className="px-4 py-2.5 bg-white border border-slate-200 rounded-md text-sm font-medium text-slate-700">
                        {daftarTahun.map(t => <option key={t} value={t}>Tahun {t}</option>)}
                    </select>

                    <div className="relative min-w-0 md:min-w-[300px]" ref={bidangDropdownRef}>
                        <button type="button" onClick={() => setIsBidangDropdownOpen(!isBidangDropdownOpen)} className="w-full text-left px-4 py-2.5 bg-white border border-slate-200 rounded-md text-sm flex items-center justify-between cursor-pointer hover:border-slate-300">
                            <span className="flex items-center gap-2 overflow-hidden text-slate-700 font-medium">
                                <Filter className="w-4 h-4 text-slate-600" />
                                <span className="truncate">{filterBidang ? bidangList.find(b => b.id.toString() === filterBidang)?.nama : "Semua Bidang"}</span>
                            </span>
                            <ChevronDown className="w-4 h-4 text-slate-600" />
                        </button>
                        {isBidangDropdownOpen && (
                            <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                                <div className="p-2 border-b bg-slate-50">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                                        <input
                                            type="text"
                                            className="w-full pl-8 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-brand-500"
                                            placeholder="Cari bidang..." aria-label="Cari bidang"
                                            value={bidangSearchTerm}
                                            onChange={(e) => setBidangSearchTerm(e.target.value)}
                                            autoFocus
                                        />
                                    </div>
                                </div>
                                <div className="max-h-60 overflow-y-auto">
                                    <button type="button" onClick={() => { setFilterBidang(""); setIsBidangDropdownOpen(false); setBidangSearchTerm(""); }} className={`w-full text-left px-4 py-2.5 text-sm cursor-pointer hover:bg-slate-50 border-b border-slate-50 font-bold ${filterBidang === "" ? 'text-brand-600 bg-brand-50/50' : 'text-slate-600'}`}>Semua Bidang</button>
                                    {bidangList.filter(b => b.nama.toLowerCase().includes(bidangSearchTerm.toLowerCase())).map(b => (
                                        <button type="button" key={b.id} onClick={() => { setFilterBidang(b.id.toString()); setIsBidangDropdownOpen(false); setBidangSearchTerm(""); }} className={`w-full text-left px-4 py-2.5 text-sm cursor-pointer transition-colors hover:bg-slate-50 ${filterBidang === b.id.toString() ? 'bg-brand-50 text-brand-600 font-bold' : 'text-slate-600'}`}>
                                            <span className="block font-bold">{b.nama}</span>
                                            <span className="block text-xs text-slate-600 mt-0.5">{b.perangkatDaerah?.nama}</span>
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
                        <tr className="bg-slate-100 text-xs font-semibold text-slate-700">
                            <th scope="col" className="px-6 py-3 w-16 text-center">No</th>
                            <th scope="col" className="px-6 py-3">Kode & Nama Sub Kegiatan</th>
                            <th scope="col" className="px-6 py-3">Bidang / OPD</th>
                            {/* Tambahkan whitespace-nowrap di header agar judul tidak pecah */}
                            <th scope="col" className="px-6 py-3 text-right whitespace-nowrap">Anggaran (Pagu)</th>
                            <th scope="col" className="px-6 py-3 text-center">Aksi</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <BarisKerangka kolom={5} />
                        ) : currentItems.length > 0 ? (
                            currentItems.map((item, idx) => (
                                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-6 py-4 text-center text-slate-600 font-medium">{indexOfFirstItem + idx + 1}</td>
                                    <td className="px-6 py-4">
                                        <div className="text-xs font-bold text-brand-500 font-mono mb-1">{item.kodeKegiatan}</div>
                                        <div className="font-bold text-slate-700 leading-relaxed text-sm">{item.nama}</div>
                                        <div className="text-xs text-slate-600 mt-1">{item._count.rekening ? `${item._count.rekening} rekening belanja` : "Rincian DPA belum diisi"}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="text-slate-600 font-bold text-xs">{item.bidang?.nama}</div>
                                        <div className="text-slate-600 text-xs mt-0.5 font-medium">{item.bidang?.perangkatDaerah?.nama}</div>
                                    </td>
                                    {/* PENTING: Gunakan whitespace-nowrap di sini agar nominal Rp
                            tidak turun ke bawah meski layar menyempit.
                        */}
                                    <td className="px-6 py-4 text-right whitespace-nowrap">
                                        <div className="text-slate-900 font-bold font-mono text-sm">
                                            Rp {new Intl.NumberFormat('id-ID').format(item.paguAnggaran)}
                                        </div>
                                        <div className="text-xs text-slate-600 mt-1 font-bold">
                                            Terpakai: Rp {new Intl.NumberFormat('id-ID').format(item.paguTerpakai || 0)}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="flex justify-center gap-1">
                                            <button onClick={() => setRincian(item)} aria-label={`Rincian DPA ${item.nama}`} title="Rincian DPA" className="inline-flex size-11 items-center justify-center text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"><ListTree className="w-4 h-4" /></button>
                                            <button onClick={() => { setSelectedData(item); setIsModalOpen(true); }} aria-label="Edit" className="inline-flex size-11 items-center justify-center text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                                            <button onClick={() => handleDelete(item.id)} aria-label="Hapus" className="inline-flex size-11 items-center justify-center text-slate-700 hover:text-red-700 hover:bg-slate-100 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={5} className="py-12 text-center text-slate-600 font-medium">
                                    Tidak ada sub kegiatan tahun {tahun} yang cocok
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {!loading && filteredData.length > 0 && (
                    <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                        <p className="text-sm text-slate-600 font-medium">Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredData.length)} dari {filteredData.length} data</p>
                        <div className="flex gap-2">
                            <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1} aria-label="Halaman sebelumnya" className="inline-flex size-11 items-center justify-center border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-colors"><ChevronLeft className="w-5 h-5 text-slate-600" /></button>
                            <div className="flex items-center gap-1">
                                {[...Array(totalPages)].map((_, i) => (
                                    <button key={i} onClick={() => setCurrentPage(i + 1)} className={`w-9 h-9 text-sm font-bold rounded-lg transition-colors ${currentPage === i + 1 ? 'bg-brand-600 text-white shadow-md' : 'text-slate-600 hover:bg-white border border-slate-200'}`}>{i + 1}</button>
                                ))}
                            </div>
                            <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages} aria-label="Halaman berikutnya" className="inline-flex size-11 items-center justify-center border border-slate-200 rounded-lg hover:bg-white disabled:opacity-50 transition-colors"><ChevronRight className="w-5 h-5 text-slate-600" /></button>
                        </div>
                    </div>
                )}
            </div>

            <ModalSubKegiatan isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={handleSubmit} initialData={selectedData} bidangList={bidangList} tahunAwal={tahun} loading={modalLoading} />
            {rincian && <ModalRekening sub={rincian} onClose={() => setRincian(null)} onSaved={() => { setRincian(null); muatUlang(); Toast.fire({ icon: "success", title: "Rincian DPA tersimpan" }); }} />}
        </div>
    );
}