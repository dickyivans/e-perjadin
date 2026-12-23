"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface Opsi {
    id: string;
    nama: string;
    ket?: string;
    /** Label dan nilainya, rata kanan di layar lebar */
    angka?: [string, string][];
}

interface Props {
    label: string;
    /** Label hanya untuk pembaca layar */
    tanpaLabel?: boolean;
    opsi: Opsi[];
    nilai: string | string[];
    onPilih: (id: string) => void;
    /** Teks tombol selama belum ada yang dipilih */
    kosong: string;
    bantuan?: string;
    salah?: string;
    disabled?: boolean;
}

/** Pilihan dengan pencarian. Nilai berupa array berarti boleh lebih dari satu, dan panelnya tetap terbuka. */
export default function Pilih({ label, tanpaLabel, opsi, nilai, onPilih, kosong, bantuan, salah, disabled }: Props) {
    const id = useId();
    const [buka, setBuka] = useState(false);
    const [cari, setCari] = useState("");
    const [aktif, setAktif] = useState(0);
    const tombol = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const ganda = Array.isArray(nilai);
    const terpilih = ganda ? undefined : opsi.find((o) => o.id === nilai);
    const hasil = opsi.filter((o) => `${o.nama} ${o.ket ?? ""}`.toLowerCase().includes(cari.toLowerCase().trim()));

    useEffect(() => {
        if (buka) panel.current?.scrollIntoView({ block: "nearest" });
    }, [buka]);
    useEffect(() => {
        if (buka) document.getElementById(`${id}-${aktif}`)?.scrollIntoView({ block: "nearest" });
    }, [buka, aktif, id]);

    const tutup = () => {
        setBuka(false);
        setCari("");
        setAktif(0);
    };
    const pilih = (o?: Opsi) => {
        if (!o) return;
        onPilih(o.id);
        if (ganda) return;
        tutup();
        tombol.current?.focus();
    };
    const tekan = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") setAktif(Math.min(aktif + 1, hasil.length - 1));
        else if (e.key === "ArrowUp") setAktif(Math.max(aktif - 1, 0));
        else if (e.key === "Enter") pilih(hasil[aktif]);
        else if (e.key === "Escape") {
            tutup();
            tombol.current?.focus();
        } else return;
        e.preventDefault();
    };

    return (
        <div className="relative" onBlur={(e) => { if (buka && !e.currentTarget.contains(e.relatedTarget)) tutup(); }}>
            <span id={`${id}-label`} className={tanpaLabel ? "sr-only" : "mb-1.5 block text-sm font-semibold text-slate-700"}>{label}</span>
            <button
                ref={tombol}
                type="button"
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={buka}
                aria-labelledby={`${id}-label ${id}-nilai`}
                aria-describedby={salah || bantuan ? `${id}-ket` : undefined}
                data-salah={salah ? "" : undefined}
                onClick={() => (buka ? tutup() : setBuka(true))}
                className={`flex min-h-11 w-full items-center justify-between gap-2 border bg-white px-4 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:bg-slate-50 ${salah ? "border-red-600" : "border-slate-300 enabled:hover:border-slate-500"}`}
            >
                <span id={`${id}-nilai`} className={`line-clamp-2 min-w-0 ${terpilih ? "font-medium text-slate-900" : "text-slate-600"}`}>{terpilih?.nama ?? kosong}</span>
                <ChevronDown className={`size-4 shrink-0 text-slate-600 transition-transform ${buka ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            {(salah || bantuan) && <p id={`${id}-ket`} className={`mt-1 text-xs ${salah ? "font-semibold text-red-700" : "text-slate-600"}`}>{salah ?? bantuan}</p>}

            {buka && (
                <div ref={panel} className={`absolute inset-x-0 z-30 ${tanpaLabel ? "top-full mt-1" : "top-[4.75rem]"} scroll-mb-28 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg`}>
                    <div className="relative border-b border-slate-200 p-2">
                        <Search className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-slate-600" aria-hidden="true" />
                        <input
                            autoFocus
                            type="text"
                            role="combobox"
                            aria-expanded="true"
                            aria-controls={`${id}-daftar`}
                            aria-activedescendant={hasil[aktif] ? `${id}-${aktif}` : undefined}
                            aria-label={`Cari ${label}`}
                            placeholder="Ketik untuk mencari"
                            value={cari}
                            onChange={(e) => { setCari(e.target.value); setAktif(0); }}
                            onKeyDown={tekan}
                            className="min-h-10 w-full border border-slate-300 pl-9 pr-4 text-sm"
                        />
                    </div>
                    <ul id={`${id}-daftar`} role="listbox" aria-label={label} aria-multiselectable={ganda || undefined} className="max-h-60 overflow-y-auto p-1">
                        {hasil.map((o, i) => {
                            const dipilih = ganda ? nilai.includes(o.id) : o.id === nilai;
                            return (
                                <li
                                    key={o.id}
                                    id={`${id}-${i}`}
                                    role="option"
                                    aria-selected={dipilih}
                                    onMouseDown={(e) => e.preventDefault()} // fokus tetap di kotak cari
                                    onMouseMove={() => setAktif(i)}
                                    onClick={() => pilih(o)}
                                    className={`flex cursor-pointer items-center justify-between gap-2 ${o.angka ? "max-sm:flex-wrap" : ""} rounded-lg px-3 py-2 text-sm ${i === aktif ? "bg-slate-100" : ""}`}
                                >
                                    <span className="min-w-0">
                                        <span className="block text-slate-900">{o.nama}</span>
                                        {o.ket && <span className="block text-xs tabular-nums text-slate-600">{o.ket}</span>}
                                    </span>
                                    {o.angka && (
                                        <span className="flex shrink-0 flex-wrap gap-x-4 text-xs tabular-nums text-slate-600 sm:ml-auto sm:text-right">
                                            {o.angka.map(([k, v]) => <span key={k} className="sm:w-36">{k} <span className="font-semibold text-slate-900">{v}</span></span>)}
                                        </span>
                                    )}
                                    {(dipilih || o.angka) && <Check className={`size-4 shrink-0 text-brand-600 ${dipilih ? "" : "invisible max-sm:hidden"}`} aria-hidden="true" />}
                                </li>
                            );
                        })}
                        {hasil.length === 0 && <li role="presentation" className="px-3 py-4 text-center text-sm text-slate-600">{cari ? `Tidak ada yang cocok dengan "${cari}"` : "Belum ada data"}</li>}
                    </ul>
                </div>
            )}
        </div>
    );
}
