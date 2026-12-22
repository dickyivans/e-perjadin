"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';

const INPUT = "min-h-12 w-full rounded-md border border-slate-400 bg-white px-4 text-base text-slate-900 placeholder:text-slate-500 focus:border-brand-600 disabled:opacity-60";

export default function LoginPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [nip, setNip] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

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
                // tombol tetap "Memeriksa" sampai dashboard tampil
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
        <main className="flex min-h-dvh items-center justify-center bg-ink p-4">
            <div className="w-full max-w-md rounded-lg bg-white p-6 sm:p-10">
                <Image src="/logo-sgu.png" alt="Lambang Kabupaten Sanggau" width={56} height={56} className="object-contain" priority />
                <h1 className="mt-5 text-2xl font-bold text-slate-900">Masuk ke e-Perjadin</h1>
                <p className="mt-1 text-sm text-slate-600">Gunakan NIP dan kata sandi Anda.</p>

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
                        <input id="nip" name="nip" type="text" inputMode="numeric" autoComplete="username" required disabled={isLoading}
                            value={nip} onChange={(e) => setNip(e.target.value)} className={INPUT} />
                    </div>
                    <div>
                        <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-900">Kata sandi</label>
                        <div className="relative">
                            <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required disabled={isLoading}
                                value={password} onChange={(e) => setPassword(e.target.value)} className={`${INPUT} pr-12`} />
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
                        {isLoading ? "Memeriksa" : "Masuk"}
                    </button>
                </form>
            </div>
        </main>
    );
}
