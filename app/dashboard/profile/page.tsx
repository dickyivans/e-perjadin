"use client";

import React, { useState, useEffect } from 'react';
import { KerangkaRincian } from "@/components/Kerangka";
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
                    perangkatDaerah: data.perangkatDaerah?.nama || '-'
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

    if (isLoading) return <KerangkaRincian judul="Pengaturan Profil" ket="Kelola informasi data diri Anda dalam SIKAT." className="max-w-3xl" />;

    return (
        <div className="max-w-3xl mx-auto">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-slate-900">Pengaturan Profil</h1>
                <p className="text-slate-600">Kelola informasi data diri Anda dalam SIKAT.</p>
            </div>

            <div className="bg-white rounded-lg p-8 md:p-10 ">
                <form onSubmit={handleSubmit} className="space-y-6">

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* NIP - READ ONLY */}
                        <div className="space-y-2">
                            <label htmlFor="profile-1" className="text-sm font-semibold text-slate-700 ml-1">NIP Pegawai (Tetap)</label>
                            <div className="relative">
                                <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                                <input id="profile-1"
                                    type="text"
                                    value={formData.nip}
                                    disabled
                                    className="w-full bg-slate-100 border border-slate-200 rounded-lg py-4 pl-12 pr-4 text-slate-600 cursor-not-allowed font-medium"
                                />
                            </div>
                        </div>

                        {/* Perangkat Daerah - READ ONLY */}
                        <div className="space-y-2">
                            <label htmlFor="profile-2" className="text-sm font-semibold text-slate-700 ml-1">Perangkat Daerah</label>
                            <div className="relative">
                                <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                                <input id="profile-2"
                                    type="text"
                                    value={formData.perangkatDaerah}
                                    disabled
                                    className="w-full bg-slate-100 border border-slate-200 rounded-lg py-4 pl-12 pr-4 text-slate-600 cursor-not-allowed font-medium"
                                />
                            </div>
                        </div>
                    </div>

                    <hr className="border-slate-100 my-2" />

                    {/* Nama Lengkap - EDITABLE */}
                    <div className="space-y-2">
                        <label htmlFor="profile-3" className="text-sm font-semibold text-slate-700 ml-1">Nama Lengkap</label>
                        <div className="relative">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-500" />
                            <input id="profile-3"
                                type="text"
                                required
                                value={formData.nama}
                                onChange={(e) => setFormData({...formData, nama: e.target.value})}
                                className="w-full bg-white border border-slate-200 rounded-lg py-4 pl-12 pr-4 text-slate-900 focus:ring-4 focus:ring-brand-500/5 focus:border-brand-500 outline-none transition-colors"
                            />
                        </div>
                    </div>

                    {/* Jabatan - EDITABLE */}
                    <div className="space-y-2">
                        <label htmlFor="profile-4" className="text-sm font-semibold text-slate-700 ml-1">Jabatan</label>
                        <input id="profile-4"
                            type="text"
                            required
                            value={formData.jabatan}
                            onChange={(e) => setFormData({...formData, jabatan: e.target.value})}
                            className="w-full bg-white border border-slate-200 rounded-lg py-4 px-6 text-slate-900 focus:ring-4 focus:ring-brand-500/5 focus:border-brand-500 outline-none transition-colors"
                        />
                    </div>

                    {message.text && (
                        <div className={`p-4 rounded-lg text-sm font-medium animate-in fade-in slide-in-from-top-2 ${
                            message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                            {message.text}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isSaving}
                        className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-lg flex items-center justify-center gap-3 transition-colors disabled:opacity-70"
                    >
                        {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                        Simpan Perubahan Profil
                    </button>
                </form>
            </div>
        </div>
    );
}