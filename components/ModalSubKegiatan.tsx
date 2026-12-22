"use client";
import React, { useState, useEffect, useRef } from 'react';
import { X, Loader2, Search, ChevronDown, DollarSign, Hash } from 'lucide-react';

interface PerangkatDaerah {
    id: number;
    nama: string;
}

interface Bidang {
    id: number;
    nama: string;
    perangkatDaerahId: number;
    perangkatDaerah: PerangkatDaerah;
}

interface SubKegiatan {
    id: number;
    nama: string;
    kodeKegiatan: string;
    paguAnggaran: number;
    tahun: number;
    _count?: { rekening: number };
    bidangId: number;
    bidang: Bidang;
}

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: {
        nama: string,
        bidangId: string,
        kodeKegiatan: string,
        paguAnggaran: number,
        tahun: number
    }) => void;
    initialData?: SubKegiatan | null;
    bidangList: Bidang[];
    tahunAwal: number;
    loading: boolean;
}

export default function ModalSubKegiatan({ isOpen, onClose, onSubmit, initialData, bidangList, tahunAwal, loading }: ModalProps) {
    const [nama, setNama] = useState("");
    const [bidangId, setBidangId] = useState("");
    const [kodeKegiatan, setKodeKegiatan] = useState("");
    const [paguAnggaran, setPaguAnggaran] = useState<string>("0");
    const [tahun, setTahun] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (initialData) {
            setNama(initialData.nama);
            setBidangId(initialData.bidangId.toString());
            setKodeKegiatan(initialData.kodeKegiatan || "");
            setPaguAnggaran(initialData.paguAnggaran?.toString() || "0");
            setTahun(initialData.tahun.toString());
        } else {
            setNama("");
            setBidangId("");
            setKodeKegiatan("");
            setPaguAnggaran("0");
            setTahun(tahunAwal.toString());
        }
    }, [initialData, isOpen, tahunAwal]);

    // Close dropdown click outside
    useEffect(() => {
        const mousedown = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setIsDropdownOpen(false);
        };
        document.addEventListener("mousedown", mousedown);
        return () => document.removeEventListener("mousedown", mousedown);
    }, []);

    const filteredBidang = bidangList.filter(b =>
        b.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.perangkatDaerah.nama.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectedBidang = bidangList.find(b => b.id.toString() === bidangId);

    const adaRincian = !!initialData?._count?.rekening;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-bold text-slate-900">{initialData ? 'Edit' : 'Tambah'} Sub Kegiatan</h3>
                    <button onClick={onClose} aria-label="Tutup" className="inline-flex size-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100"><X className="w-5 h-5" /></button>
                </div>

                <div className="p-6 space-y-4 overflow-y-auto">
                    {/* Filter Bidang */}
                    <div className="relative" ref={dropdownRef}>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5">Bidang Pelaksana</label>
                        <button type="button" onClick={() => setIsDropdownOpen(!isDropdownOpen)} className="w-full text-left px-4 py-2.5 border border-slate-200 rounded-md flex items-center justify-between cursor-pointer text-sm hover:border-brand-300 transition-colors bg-slate-50/50">
                            <span className={bidangId ? 'text-slate-900 font-medium' : 'text-slate-600'}>
                                {selectedBidang ? `${selectedBidang.nama} (${selectedBidang.perangkatDaerah.nama})` : "Pilih Bidang..."}
                            </span>
                            <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isDropdownOpen && (
                            <div className="absolute z-[110] w-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
                                <div className="p-2 border-b bg-slate-50">
                                    <input type="text" className="w-full px-4 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-brand-500/20" placeholder="Cari bidang..." aria-label="Cari bidang" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} autoFocus />
                                </div>
                                <div className="max-h-48 overflow-y-auto">
                                    {filteredBidang.map((b) => (
                                        <button type="button" key={b.id} onClick={() => { setBidangId(b.id.toString()); setIsDropdownOpen(false); }} className={`w-full text-left px-4 py-2.5 text-sm hover:bg-brand-50 cursor-pointer transition-colors ${bidangId === b.id.toString() ? 'bg-brand-50' : ''}`}>
                                            <span className="block font-bold text-slate-700 leading-tight">{b.nama}</span>
                                            <span className="block text-xs text-slate-600 mt-1 font-medium">{b.perangkatDaerah.nama}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div>
                        <label htmlFor="modal-sub-kegiatan-tahun" className="block text-xs font-bold text-slate-600 mb-1.5">Tahun Anggaran</label>
                        <input id="modal-sub-kegiatan-tahun" type="number" min={2020} max={2100} className="w-full px-4 py-2.5 border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-brand-500/20" value={tahun} onChange={(e) => setTahun(e.target.value)} />
                    </div>

                    {/* Kode Kegiatan */}
                    <div>
                        <label htmlFor="modal-sub-kegiatan-1" className="block text-xs font-bold text-slate-600 mb-1.5">Kode Sub Kegiatan</label>
                        <div className="relative">
                            <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                            <input id="modal-sub-kegiatan-1" type="text" className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-brand-500/20" placeholder="Contoh: 2.20.01.2.01.0009" value={kodeKegiatan} onChange={(e) => setKodeKegiatan(e.target.value)} />
                        </div>
                    </div>

                    {/* Pagu Anggaran */}
                    <div>
                        <label htmlFor="modal-sub-kegiatan-2" className="block text-xs font-bold text-slate-600  mb-1.5">Pagu Anggaran</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-600">Rp</span>
                            <input id="modal-sub-kegiatan-2" type="number" className="w-full pl-11 pr-4 py-2.5 border border-slate-200 rounded-md text-sm font-mono focus:ring-2 focus:ring-brand-500/20" placeholder="0" value={paguAnggaran} onChange={(e) => setPaguAnggaran(e.target.value)} disabled={adaRincian} />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600">{adaRincian ? "Pagu mengikuti jumlah rincian DPA." : "Akan diganti otomatis setelah rincian DPA diisi."}</p>
                    </div>

                    {/* Nama Sub Kegiatan */}
                    <div>
                        <label htmlFor="modal-sub-kegiatan-3" className="block text-xs font-bold text-slate-600  mb-1.5">Nama Sub Kegiatan</label>
                        <textarea id="modal-sub-kegiatan-3" className="w-full px-4 py-2.5 border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-brand-500/20 min-h-[100px]" placeholder="Masukkan deskripsi lengkap..." value={nama} onChange={(e) => setNama(e.target.value)} />
                    </div>
                </div>

                <div className="p-6 bg-slate-50 border-t flex gap-3">
                    <button onClick={onClose} className="flex-1 px-4 py-2.5 text-slate-600 font-bold text-sm hover:bg-slate-200 rounded-md transition-colors">Batal</button>
                    <button
                        disabled={loading || !nama || !bidangId || !kodeKegiatan || !tahun}
                        onClick={() => onSubmit({ nama, bidangId, kodeKegiatan, paguAnggaran: parseFloat(paguAnggaran), tahun: Number(tahun) })}
                        className="flex-1 px-4 py-2.5 bg-brand-600 text-white font-bold text-sm rounded-md hover:bg-brand-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Simpan Data'}
                    </button>
                </div>
            </div>
        </div>
    );
}