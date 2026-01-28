"use client";

import React, { useState } from 'react';
import {
    Lock, Save, Loader2, AlertCircle,
    CheckCircle2, ShieldCheck, Eye, EyeOff, XCircle
} from 'lucide-react';

export default function ChangePasswordPage() {
    const [isSaving, setIsSaving] = useState(false);
    const [showPasswords, setShowPasswords] = useState({
        old: false,
        new: false,
        confirm: false
    });
    const [formData, setFormData] = useState({
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [status, setStatus] = useState<{ type: 'success' | 'error' | '', text: string }>({ type: '', text: '' });

    // Validasi Real-time: Cek apakah konfirmasi cocok
    const isMismatch = formData.confirmPassword !== '' && formData.newPassword !== formData.confirmPassword;

    const toggleVisibility = (field: keyof typeof showPasswords) => {
        setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
    };

    const validatePassword = (password: string) => {
        const minLength = password.length >= 8;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(password);

        if (!minLength) return "Password minimal harus 8 karakter.";
        if (!hasUpperCase) return "Password harus mengandung minimal satu huruf besar.";
        if (!hasNumber) return "Password harus mengandung minimal satu angka.";
        if (!hasSymbol) return "Password harus mengandung minimal satu simbol.";

        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus({ type: '', text: '' });

        if (isMismatch) {
            return setStatus({ type: 'error', text: 'Konfirmasi password tidak cocok.' });
        }

        const passwordError = validatePassword(formData.newPassword);
        if (passwordError) {
            return setStatus({ type: 'error', text: passwordError });
        }

        setIsSaving(true);
        try {
            const res = await fetch("/api/me/change-password", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    oldPassword: formData.oldPassword,
                    newPassword: formData.newPassword
                }),
            });

            const data = await res.json();
            if (res.ok) {
                setStatus({ type: 'success', text: 'Password berhasil diperbarui!' });
                setFormData({ oldPassword: '', newPassword: '', confirmPassword: '' });
            } else {
                setStatus({ type: 'error', text: data.message });
            }
        } catch (error) {
            setStatus({ type: 'error', text: 'Gagal menghubungi server.' });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto py-4">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-slate-900">Ganti Password</h1>
                <p className="text-slate-500 mt-1">Amankan akun Anda dengan kombinasi password yang kuat.</p>
            </div>

            <div className="bg-white rounded-[2.5rem] p-8 md:p-10 border border-slate-200 shadow-sm transition-all">
                <form onSubmit={handleSubmit} className="space-y-6">

                    {/* Password Lama */}
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700 ml-1">Password Saat Ini</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type={showPasswords.old ? "text" : "password"}
                                required
                                value={formData.oldPassword}
                                onChange={(e) => setFormData({...formData, oldPassword: e.target.value})}
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-12 text-slate-900 focus:bg-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all"
                                placeholder="Masukkan password lama"
                            />
                            <button
                                type="button"
                                onClick={() => toggleVisibility('old')}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                {showPasswords.old ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    <div className="bg-indigo-50/50 rounded-2xl p-5 border border-indigo-100/50">
                        <div className="flex gap-3">
                            <ShieldCheck className="w-5 h-5 text-indigo-500 shrink-0" />
                            <div>
                                <p className="text-xs font-bold text-indigo-900 mb-2 uppercase tracking-wider">Keamanan Password:</p>
                                <ul className="text-[11px] text-indigo-700 grid grid-cols-2 gap-x-4 gap-y-1.5 list-disc ml-4 font-medium">
                                    <li className={formData.newPassword.length >= 8 ? "text-green-600 font-bold" : ""}>Minimal 8 Karakter</li>
                                    <li className={/[A-Z]/.test(formData.newPassword) ? "text-green-600 font-bold" : ""}>Huruf Besar (A-Z)</li>
                                    <li className={/[0-9]/.test(formData.newPassword) ? "text-green-600 font-bold" : ""}>Angka (0-9)</li>
                                    <li className={/[!@#$%^&*()]/.test(formData.newPassword) ? "text-green-600 font-bold" : ""}>Simbol (!@#$)</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Password Baru */}
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700 ml-1">Password Baru</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-400" />
                            <input
                                type={showPasswords.new ? "text" : "password"}
                                required
                                value={formData.newPassword}
                                onChange={(e) => setFormData({...formData, newPassword: e.target.value})}
                                className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-12 text-slate-900 focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all shadow-sm"
                                placeholder="Password baru"
                            />
                            <button
                                type="button"
                                onClick={() => toggleVisibility('new')}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                {showPasswords.new ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Konfirmasi Password Baru */}
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700 ml-1">Konfirmasi Password Baru</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-400" />
                            <input
                                type={showPasswords.confirm ? "text" : "password"}
                                required
                                value={formData.confirmPassword}
                                onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                                className={`w-full bg-white border rounded-2xl py-4 pl-12 pr-12 text-slate-900 focus:ring-4 outline-none transition-all shadow-sm ${
                                    isMismatch
                                        ? 'border-red-500 focus:ring-red-500/5 focus:border-red-500'
                                        : 'border-slate-200 focus:ring-indigo-500/5 focus:border-indigo-500'
                                }`}
                                placeholder="Ulangi password baru"
                            />
                            <button
                                type="button"
                                onClick={() => toggleVisibility('confirm')}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                {showPasswords.confirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                        {/* Real-time Feedback Error */}
                        {isMismatch && (
                            <div className="flex items-center gap-1.5 mt-1.5 text-red-500 ml-1 animate-in fade-in slide-in-from-left-1">
                                <XCircle className="w-4 h-4" />
                                <span className="text-[11px] font-bold">Password tidak cocok dengan di atas</span>
                            </div>
                        )}
                    </div>

                    {status.text && (
                        <div className={`p-4 rounded-2xl flex items-center gap-3 text-sm font-semibold animate-in zoom-in-95 ${
                            status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                            {status.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                            {status.text}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isSaving || isMismatch}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-lg shadow-indigo-500/20 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                        Simpan Password Baru
                    </button>
                </form>
            </div>
        </div>
    );
}