"use client";
import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (nama: string) => void;
    initialData?: { id: number, nama: string } | null;
    loading: boolean;
}

export default function ModalOPD({ isOpen, onClose, onSubmit, initialData, loading }: ModalProps) {
    const [nama, setNama] = useState("");

    // Cegah simpan jika nama kosong atau tidak berubah saat mode edit
    const isUnchanged = initialData ? nama.trim() === initialData.nama : false;
    const isDisabled = loading || !nama.trim() || isUnchanged;

    useEffect(() => {
        if (initialData) setNama(initialData.nama);
        else setNama("");
    }, [initialData, isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-bold text-slate-900">{initialData ? 'Edit' : 'Tambah'} Perangkat Daerah</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nama Perangkat Daerah</label>
                        <input
                            type="text"
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all "
                            placeholder="Contoh: DINAS KESEHATAN"
                            value={nama}
                            onChange={(e) => setNama(e.target.value)}
                        />
                    </div>
                </div>
                <div className="p-6 bg-slate-50 border-t flex gap-3">
                    <button onClick={onClose} className="flex-1 px-4 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-all">Batal</button>
                    <button
                        disabled={isDisabled}
                        onClick={() => onSubmit(nama)}
                        className="flex-1 px-4 py-2.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/20"
                    >
                        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                        Simpan Data
                    </button>
                </div>
            </div>
        </div>
    );
}