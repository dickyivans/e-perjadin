"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, User } from 'lucide-react';

const IKON = "pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-500";
const INPUT = "min-h-12 w-full rounded-md border border-slate-400 bg-slate-50 pl-12 pr-4 text-base text-slate-900 placeholder:text-slate-500 focus:border-brand-600 disabled:opacity-60";

export default function FormMasuk() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [nip, setNip] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    // Bangunkan server selagi pengguna mengetik
    useEffect(() => { fetch("/api/login").catch(() => { }); }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setErrorMessage("");

        try {
            const res = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nip, password }),
            });
            if (res.ok) {
                // tombol tetap "Memeriksa" sampai app/loading.tsx tampil
                router.replace('/dashboard');
                return;
            }
            setErrorMessage((await res.json()).message);
        } catch {
            setErrorMessage("Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.");
        }
        setIsLoading(false);
    };

    return (
        <div>
            <h2 className="text-2xl font-bold text-slate-900">Selamat Datang</h2>
            <p className="mt-1 text-sm text-slate-600">Masuk dengan NIP dan kata sandi Anda.</p>

            <div role="alert">
                {errorMessage && (
                    <p className="mt-6 flex items-start gap-3 rounded-md bg-brand-50 p-3 text-sm text-brand-800">
                        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {errorMessage}
                    </p>
                )}
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-5">
                <div>
                    <label htmlFor="nip" className="mb-1.5 block text-sm font-semibold text-slate-900">NIP</label>
                    <div className="relative">
                        <User className={IKON} aria-hidden="true" />
                        <input id="nip" name="nip" type="text" inputMode="numeric" autoComplete="username" required disabled={isLoading}
                            value={nip} onChange={(e) => setNip(e.target.value)} placeholder="Masukkan 18 digit NIP" className={INPUT} />
                    </div>
                </div>
                <div>
                    <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-900">Kata sandi</label>
                    <div className="relative">
                        <Lock className={IKON} aria-hidden="true" />
                        <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required disabled={isLoading}
                            value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan kata sandi" className={`${INPUT} pr-12!`} />
                        <button type="button" onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-md text-slate-600 hover:text-slate-900">
                            {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                        </button>
                    </div>
                </div>
                <button type="submit" disabled={isLoading}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-brand-600 font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-70">
                    {isLoading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    {isLoading ? "Memeriksa" : "Masuk ke akun"}
                    {!isLoading && <ArrowRight className="size-4" aria-hidden="true" />}
                </button>
            </form>
        </div>
    );
}
