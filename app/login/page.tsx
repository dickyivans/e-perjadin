"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, User, Eye, EyeOff, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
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
    const [loadingSuccess, setLoadingSuccess] = useState(false);
    const [resetKey, setResetKey] = useState(0);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!turnstileToken) {
            setErrorMessage("Harap selesaikan verifikasi keamanan.");
            return;
        }

        setIsLoading(true);
        setLoadingSuccess(false);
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
                // ✅ Update ke success state
                setLoadingSuccess(true);
                setLoadingText("Login berhasil! Mengalihkan...");

                // ✅ Redirect setelah animasi success
                setTimeout(() => {
                    router.push('/dashboard');
                    setTimeout(() => router.refresh(), 50);
                }, 1000);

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
    };

    return (
        <main className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[30%] h-[30%] bg-indigo-600/10 blur-[120px] rounded-full" />
            <div className="absolute bottom-0 left-0 w-[30%] h-[30%] bg-blue-600/10 blur-[120px] rounded-full" />

            {/* ✅ LOADING POPUP OVERLAY */}
            {isLoading && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in duration-200">
                    <div className="bg-slate-900/95 border border-white/10 rounded-3xl p-8 shadow-2xl max-w-sm w-full mx-4 animate-in zoom-in-95 duration-300">
                        <div className="flex flex-col items-center text-center space-y-4">
                            {loadingSuccess ? (
                                <>
                                    <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center animate-in zoom-in duration-300">
                                        <CheckCircle className="w-10 h-10 text-green-500" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white mb-2">Berhasil!</h3>
                                        <p className="text-slate-300">{loadingText}</p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="w-16 h-16 bg-indigo-500/20 rounded-full flex items-center justify-center">
                                        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white mb-2">Mohon Tunggu</h3>
                                        <p className="text-slate-300 mb-4">{loadingText}</p>
                                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden w-48 mx-auto">
                                            <div className="h-full bg-indigo-500 rounded-full animate-pulse" style={{ width: '70%' }}></div>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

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

                        {/* ✅ TOMBOL TETAP SAMA */}
                        <button
                            type="submit"
                            disabled={isLoading || !turnstileToken}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-2xl shadow-xl shadow-indigo-500/10 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group"
                        >
                            <span>Masuk Sekarang</span>
                            <svg
                                className="w-5 h-5 transform group-hover:translate-x-1 transition-transform"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                        </button>
                    </form>
                </div>
            </div>
        </main>
    );
}