"use client";

import React, { useState, useEffect } from 'react';
import { Loader2, Save, User, ShieldCheck, Building2 } from 'lucide-react';

export default function ProfilePage() {
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [formData, setFormData] = useState({
        nip: '',
        nama: '',
        jabatan: '',
        pangkatGol: '',
        perangkatDaerah: ''
    });
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        fetch("/api/me")
            .then(res => res.json())
            .then(data => {
                setFormData({
                    nip: data.nip,
                    nama: data.nama,
                    jabatan: data.jabatan,
                    pangkatGol: data.pangkatGol || '',
                    perangkatDaerah: data.perangkatDaerah || '-'
                });
                setIsLoading(false);
            });
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage({ type: '', text: '' });

        try {
            const res = await fetch("/api/me/update", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nama: formData.nama,
                    jabatan: formData.jabatan,
                    pangkatGol: formData.pangkatGol
                }),
            });

            if (res.ok) {
                setMessage({ type: 'success', text: 'Profil berhasil diperbarui!' });
                setTimeout(() => window.location.reload(), 1500);
            } else {
                setMessage({ type: 'error', text: 'Gagal memperbarui profil.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Terjadi kesalahan sistem.' });
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-indigo-600" /></div>;

    return (
        <div className="max-w-3xl mx-auto">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-slate-900">Pengaturan Profil</h1>
                <p className="text-slate-500">Kelola informasi data diri Anda dalam sistem e-Perjadin.</p>
            </div>

            <div className="bg-white rounded-[2.5rem] p-8 md:p-10 border border-slate-200 shadow-sm">
                <form onSubmit={handleSubmit} className="space-y-6">

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* NIP - READ ONLY */}
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700 ml-1">NIP Pegawai (Tetap)</label>
                            <div className="relative">
                                <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="text"
                                    value={formData.nip}
                                    disabled
                                    className="w-full bg-slate-100 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-500 cursor-not-allowed font-medium"
                                />
                            </div>
                        </div>

                        {/* Perangkat Daerah - READ ONLY */}
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700 ml-1">Perangkat Daerah</label>
                            <div className="relative">
                                <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="text"
                                    value={formData.perangkatDaerah}
                                    disabled
                                    className="w-full bg-slate-100 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-500 cursor-not-allowed font-medium"
                                />
                            </div>
                        </div>
                    </div>

                    <hr className="border-slate-100 my-2" />

                    {/* Nama Lengkap - EDITABLE */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700 ml-1">Nama Lengkap</label>
                        <div className="relative">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-500" />
                            <input
                                type="text"
                                required
                                value={formData.nama}
                                onChange={(e) => setFormData({...formData, nama: e.target.value})}
                                className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all"
                            />
                        </div>
                    </div>

                    {/* Jabatan - EDITABLE */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700 ml-1">Jabatan</label>
                        <input
                            type="text"
                            required
                            value={formData.jabatan}
                            onChange={(e) => setFormData({...formData, jabatan: e.target.value})}
                            className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-6 text-slate-900 focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all"
                        />
                    </div>

                    {message.text && (
                        <div className={`p-4 rounded-2xl text-sm font-medium animate-in fade-in slide-in-from-top-2 ${
                            message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                            {message.text}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isSaving}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-lg shadow-indigo-500/25 active:scale-[0.98] disabled:opacity-70"
                    >
                        {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                        Simpan Perubahan Profil
                    </button>
                </form>
            </div>
        </div>
    );
}