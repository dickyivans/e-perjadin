"use client";

import { Printer } from "lucide-react";

export default function TombolCetak() {
    return (
        <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">
            <Printer className="size-4" aria-hidden="true" /> Cetak atau simpan PDF
        </button>
    );
}
