"use client";
import React, { useState, useEffect, useRef } from 'react';
import { X, Loader2, Search, ChevronDown } from 'lucide-react';

interface PerangkatDaerah {
    id: number;
    nama: string;
}

interface Bidang {
    id: number;
    nama: string;
    kodeSurat?: string; // Tambahkan field kodeSurat
    perangkatDaerahId: number;
}

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    // Update signature onSubmit untuk menyertakan kodeSurat
    onSubmit: (data: { nama: string, perangkatDaerahId: string, kodeSurat: string }) => void;
    initialData?: Bidang | null;
    perangkatDaerahList: PerangkatDaerah[];
    loading: boolean;
}

export default function ModalBidang({ isOpen, onClose, onSubmit, initialData, perangkatDaerahList, loading }: ModalProps) {
    const [nama, setNama] = useState("");
    const [pdId, setPdId] = useState("");
    const [kodeSurat, setKodeSurat] = useState(""); // State baru untuk kode surat

    // State untuk Searchable Select
    const [searchTerm, setSearchTerm] = useState("");
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (initialData) {
            setNama(initialData.nama);
            setPdId(initialData.perangkatDaerahId.toString());
            setKodeSurat(initialData.kodeSurat || ""); // Set initial value kode surat
        } else {
            setNama("");
            setPdId("");
            setKodeSurat(""); // Reset kode surat
        }
        setSearchTerm("");
        setIsDropdownOpen(false);
    }, [initialData, isOpen]);

    // Close dropdown saat klik di luar
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredPD = perangkatDaerahList.filter(pd =>
        pd.nama.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectedPDNama = perangkatDaerahList.find(pd => pd.id.toString() === pdId)?.nama;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 animate-in fade-in duration-200">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md overflow-hidden">
                <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-bold text-slate-900">{initialData ? 'Edit' : 'Tambah'} Bidang</h3>
                    <button onClick={onClose} aria-label="Tutup" className="inline-flex size-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6 space-y-4">
                    {/* Searchable Select Perangkat Daerah */}
                    <div className="relative" ref={dropdownRef}>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Perangkat Daerah</label>
                        <button
                            type="button"
                            onClick={() => !loading && setIsDropdownOpen(!isDropdownOpen)}
                            className={`w-full px-4 py-2.5 border border-slate-200 rounded-md flex items-center justify-between cursor-pointer transition-colors text-sm ${isDropdownOpen ? 'ring-2 ring-brand-500/20 border-brand-500' : ''}`}
                        >
                            <span className={pdId ? 'text-slate-900' : 'text-slate-600'}>
                                {selectedPDNama || "Pilih Perangkat Daerah..."}
                            </span>
                            <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {isDropdownOpen && (
                            <div className="absolute z-[110] w-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden animate-in zoom-in-95 duration-100">
                                <div className="p-2 border-b bg-slate-50">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                                        <input
                                            type="text"
                                            className="w-full pl-8 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-brand-500"
                                            placeholder="Cari perangkat daerah..." aria-label="Cari perangkat daerah"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            autoFocus
                                        />
                                    </div>
                                </div>
                                <div className="max-h-48 overflow-y-auto">
                                    {filteredPD.length > 0 ? (
                                        filteredPD.map((pd) => (
                                            <button
                                                type="button"
                                                key={pd.id}
                                                onClick={() => {
                                                    setPdId(pd.id.toString());
                                                    setIsDropdownOpen(false);
                                                    setSearchTerm("");
                                                }}
                                                className={`w-full text-left px-4 py-2 text-sm cursor-pointer transition-colors ${pdId === pd.id.toString() ? 'bg-brand-50 text-brand-600 font-semibold' : 'hover:bg-slate-50 text-slate-600'}`}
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

                    <div>
                        <label htmlFor="modal-bidang-1" className="block text-sm font-semibold text-slate-700 mb-1.5">Nama Bidang</label>
                        <input id="modal-bidang-1"
                            type="text"
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500/20 outline-none transition-colors text-sm"
                            placeholder="Contoh: Bidang Sekretariat"
                            value={nama}
                            onChange={(e) => setNama(e.target.value)}
                        />
                    </div>

                    {/* Field Baru: Kode Surat */}
                    <div>
                        <label htmlFor="modal-bidang-2" className="block text-sm font-semibold text-slate-700 mb-1.5">Kode Surat</label>
                        <input id="modal-bidang-2"
                            type="text"
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500/20 outline-none transition-colors text-sm font-mono"
                            placeholder="Contoh: 000.1.2.3"
                            value={kodeSurat}
                            onChange={(e) => setKodeSurat(e.target.value)}
                        />
                        <p className="text-xs text-slate-600 mt-1 leading-tight">*Kode ini akan muncul otomatis pada penomoran SPD bidang terkait.</p>
                    </div>
                </div>
                <div className="p-6 bg-slate-50 border-t flex gap-3">
                    <button onClick={onClose} className="flex-1 px-4 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-md transition-colors">Batal</button>
                    <button
                        disabled={loading || !nama || !pdId}
                        onClick={() => onSubmit({ nama, perangkatDaerahId: pdId, kodeSurat })}
                        className="flex-1 px-4 py-2.5 bg-brand-600 text-white font-medium rounded-md hover:bg-brand-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors "
                    >
                        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                        Simpan Data
                    </button>
                </div>
            </div>
        </div>
    );
}