"use client";

export default function Error({ error }: { error: Error & { digest?: string } }) {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-slate-100 p-4">
            <div role="alert" className="w-full max-w-md rounded-lg bg-white p-8 text-center">
                <h1 className="text-lg font-bold text-slate-900">Halaman gagal dimuat</h1>
                <p className="mt-2 text-sm text-slate-600">Server tidak bisa menyiapkan halaman ini. Muat ulang, dan bila tetap gagal, sampaikan kode di bawah ke pengelola aplikasi.</p>
                {error.digest && <p className="mt-3 text-sm font-semibold text-slate-900">Kode: {error.digest}</p>}
                <button type="button" onClick={() => window.location.reload()} className="mt-6 min-h-11 rounded-md bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-700">
                    Muat ulang
                </button>
            </div>
        </main>
    );
}
