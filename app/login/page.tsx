"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, User, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';

export default function LoginPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [nip, setNip] = useState("");
    const [password, setPassword] = useState("");
    const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState("");
    const [loadingText, setLoadingText] = useState("Memverifikasi...");
    const [resetKey, setResetKey] = useState(0);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!turnstileToken) {
            setErrorMessage("Harap selesaikan verifikasi keamanan.");
            return;
        }

        setIsLoading(true);
        setErrorMessage("");
        setLoadingText("Memverifikasi...");

        try {
            const res = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nip, password, token: turnstileToken }),
            });

            const data = await res.json();

            if (res.ok) {
                // ✅ Optimistic UI - Update loading text
                setLoadingText("Login berhasil! Mengalihkan...");

                // ✅ Optimistic Navigation - Redirect cepat
                setTimeout(() => {
                    router.push('/dashboard');
                    // Background refresh setelah redirect
                    setTimeout(() => router.refresh(), 50);
                }, 300); // Small delay untuk user melihat success message

            } else {
                setErrorMessage(data.message);
                setTurnstileToken(null);
                setResetKey(prev => prev + 1);
                setIsLoading(false);
            }
        } catch (error) {
            setErrorMessage("Terjadi kesalahan sistem.");
            setIsLoading(false);
        }
        // Note: tidak set isLoading(false) di success case agar loading tetap show sampai redirect
    };

    return (
        <main className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[30%] h-[30%] bg-indigo-600/10 blur-[120px] rounded-full" />
            <div className="absolute bottom-0 left-0 w-[30%] h-[30%] bg-blue-600/10 blur-[120px] rounded-full" />

            <div className="w-full max-w-md relative z-10">
                <div className="bg-slate-900/50 backdrop-blur-2xl border border-white/10 p-8 md:p-10 rounded-[2.5rem] shadow-2xl">
                    <div className="text-center mb-10">
                        <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/20">
                            <Lock className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-3xl font-bold text-white tracking-tight">Login Dashboard</h1>
                    </div>

                    {errorMessage && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                            <p className="text-sm text-red-200 leading-relaxed">{errorMessage}</p>
                        </div>
                    )}

                    {/* ✅ Loading Overlay with Better UX */}
                    {isLoading && (
                        <div className="mb-6 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                            <Loader2 className="w-5 h-5 text-indigo-400 animate-spin shrink-0" />
                            <div className="flex-1">
                                <p className="text-sm text-indigo-200 font-medium">{loadingText}</p>
                                <div className="mt-2 h-1 bg-indigo-900/50 rounded-full overflow-hidden">
                                    <div className="h-full bg-indigo-500 animate-pulse rounded-full" style={{ width: '70%' }}></div>
                                </div>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300 ml-1">NIP Pegawai</label>
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                <input
                                    type="text"
                                    required
                                    disabled={isLoading}
                                    value={nip}
                                    onChange={(e) => setNip(e.target.value)}
                                    className="w-full bg-slate-800/50 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-slate-600 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="Masukkan NIP Anda"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300 ml-1">Kata Sandi</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    required
                                    disabled={isLoading}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-slate-800/50 border border-white/5 rounded-2xl py-4 pl-12 pr-12 text-white placeholder:text-slate-600 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="••••••••"
                                />
                                <button
                                    type="button"
                                    disabled={isLoading}
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors disabled:opacity-50"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        {/* WIDGET TURNSTILE */}
                        <div className="flex justify-center py-2">
                            <div className={`transition-opacity duration-300 ${isLoading ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                                <Turnstile
                                    key={resetKey}
                                    siteKey="0x4AAAAAACV4kG-8fkl8syZ_"
                                    onSuccess={(token) => setTurnstileToken(token)}
                                    onExpire={() => setTurnstileToken(null)}
                                    onError={() => setErrorMessage("Gagal memuat verifikasi keamanan.")}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading || !turnstileToken}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-2xl shadow-xl shadow-indigo-500/10 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    <span>{loadingText}</span>
                                </>
                            ) : (
                                <>
                                    <span>Masuk Sekarang</span>
                                    <svg
                                        className="w-5 h-5 transform group-hover:translate-x-1 transition-transform"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                    </svg>
                                </>
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </main>
    );
}