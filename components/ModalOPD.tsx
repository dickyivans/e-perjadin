"use client";
import React, { useState, useEffect } from 'react';
import { X, Loader2, MapPin, Phone, Globe, Mail, Hash } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: any) => void;
    initialData?: any | null;
    loading: boolean;
}

export default function ModalOPD({ isOpen, onClose, onSubmit, initialData, loading }: ModalProps) {
    const [formData, setFormData] = useState({
        nama: "",
        alamat: "",
        kodepos: "",
        telp: "",
        faks: "",
        website: "",
        email: ""
    });

    // Reset atau isi form saat modal dibuka/data awal berubah
    useEffect(() => {
        if (initialData) {
            setFormData({
                nama: initialData.nama || "",
                alamat: initialData.alamat || "",
                kodepos: initialData.kodepos || "",
                telp: initialData.telp || "",
                faks: initialData.faks || "",
                website: initialData.website || "",
                email: initialData.email || ""
            });
        } else {
            setFormData({
                nama: "",
                alamat: "",
                kodepos: "",
                telp: "",
                faks: "",
                website: "",
                email: ""
            });
        }
    }, [initialData, isOpen]);

    // Logika validasi: Cek apakah data berubah dibanding data awal
    const isUnchanged = initialData ? (
        formData.nama === (initialData.nama || "") &&
        formData.alamat === (initialData.alamat || "") &&
        formData.kodepos === (initialData.kodepos || "") &&
        formData.telp === (initialData.telp || "") &&
        formData.faks === (initialData.faks || "") &&
        formData.website === (initialData.website || "") &&
        formData.email === (initialData.email || "")
    ) : false;

    const isDisabled = loading || !formData.nama.trim() || isUnchanged;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 animate-in fade-in duration-200">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b shrink-0">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">{initialData ? 'Edit' : 'Tambah'} Perangkat Daerah</h3>
                        <p className="text-xs text-slate-600 mt-1">Lengkapi informasi detail unit organisasi</p>
                    </div>
                    <button onClick={onClose} aria-label="Tutup" className="inline-flex size-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body - Scrollable */}
                <div className="p-6 space-y-5 overflow-y-auto">
                    {/* Nama OPD */}
                    <div>
                        <label htmlFor="modal-o-p-d-1" className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-2">
                            Nama Perangkat Daerah <span className="text-red-700">*</span>
                        </label>
                        <input id="modal-o-p-d-1"
                            type="text"
                            required
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-colors"
                            placeholder="Contoh: DINAS KOMUNIKASI DAN INFORMATIKA"
                            value={formData.nama}
                            onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                        />
                    </div>

                    {/* Alamat */}
                    <div>
                        <label htmlFor="modal-o-p-d-2" className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-slate-600" /> Alamat Kantor
                        </label>
                        <textarea id="modal-o-p-d-2"
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-colors"
                            placeholder="Jl. Protokol No. 123..."
                            rows={2}
                            value={formData.alamat}
                            onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                        />
                    </div>

                    {/* Grid Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="modal-o-p-d-3" className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-2">
                                <Hash className="w-4 h-4 text-slate-600" /> Kode Pos
                            </label>
                            <input id="modal-o-p-d-3"
                                type="text"
                                className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-colors"
                                placeholder="12345"
                                value={formData.kodepos}
                                onChange={(e) => setFormData({ ...formData, kodepos: e.target.value })}
                            />
                        </div>
                        <div>
                            <label htmlFor="modal-o-p-d-4" className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-2">
                                <Phone className="w-4 h-4 text-slate-600" /> No. Telepon
                            </label>
                            <input id="modal-o-p-d-4"
                                type="text"
                                className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-colors"
                                placeholder="(021) 123456"
                                value={formData.telp}
                                onChange={(e) => setFormData({ ...formData, telp: e.target.value })}
                            />
                        </div>
                        <div>
                            <label htmlFor="modal-o-p-d-5" className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-2">
                                <Hash className="w-4 h-4 text-slate-600" /> No. Faks
                            </label>
                            <input id="modal-o-p-d-5"
                                type="text"
                                className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-colors"
                                placeholder="(021) 123456"
                                value={formData.faks}
                                onChange={(e) => setFormData({ ...formData, faks: e.target.value })}
                            />
                        </div>
                        <div>
                            <label htmlFor="modal-o-p-d-6" className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-2">
                                <Mail className="w-4 h-4 text-slate-600" /> Email Dinas
                            </label>
                            <input id="modal-o-p-d-6"
                                type="email"
                                className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-colors"
                                placeholder="opd@daerah.go.id"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label htmlFor="modal-o-p-d-7" className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-2">
                                <Globe className="w-4 h-4 text-slate-600" /> Website Resmi
                            </label>
                            <input id="modal-o-p-d-7"
                                type="text"
                                className="w-full px-4 py-2.5 border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-colors"
                                placeholder="https://opd.daerah.go.id"
                                value={formData.website}
                                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                            />
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 bg-slate-50 border-t flex gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 px-4 py-2.5 text-slate-600 font-bold hover:bg-slate-100 rounded-md transition-colors border border-slate-200"
                    >
                        Batal
                    </button>
                    <button
                        disabled={isDisabled}
                        onClick={() => onSubmit(formData)}
                        className="flex-1 px-4 py-2.5 bg-brand-600 text-white font-bold rounded-md hover:bg-brand-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors "
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                        {initialData ? 'Simpan Perubahan' : 'Simpan Data'}
                    </button>
                </div>
            </div>
        </div>
    );
}