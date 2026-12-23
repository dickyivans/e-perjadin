"use client";

import { useRef } from "react";
import { Maximize } from "lucide-react";

/** Isi yang bisa dibuka satu layar penuh; keluar dengan tombol yang sama atau Esc. */
export default function LayarPenuh({ children }: { children: React.ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const ganti = () => (document.fullscreenElement ? document.exitFullscreen() : ref.current?.requestFullscreen())?.catch(() => {});
    return (
        <div ref={ref} className="rounded-lg bg-white p-5 [&:fullscreen]:overflow-auto [&:fullscreen]:rounded-none [&:fullscreen]:p-8">
            {/* iPhone tidak mendukung layar penuh untuk bagian halaman */}
            <button type="button" onClick={ganti} className="float-right ml-4 hidden min-h-11 items-center gap-2 rounded-md border border-slate-300 px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50 lg:inline-flex">
                <Maximize className="size-4" aria-hidden="true" /> Layar penuh
            </button>
            {children}
        </div>
    );
}
