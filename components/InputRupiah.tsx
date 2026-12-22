"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { bacaRupiah, bacaTempelan, formatRupiah } from "@/lib/rupiah";

type Props = Omit<React.ComponentProps<"input">, "value" | "onChange" | "type" | "min" | "ref"> & {
    value: string | number;
    /** Menerima teks angka biasa, misalnya "1500000.5", atau "" bila kosong */
    onChange: (nilai: string) => void;
    /** Nilai terkecil yang diterima saat formulir dikirim */
    min?: number;
};

/** Kolom nominal: titik ribuan dan "Rp" muncul selama diketik. */
export default function InputRupiah({ value, onChange, min = 0, ...sisa }: Props) {
    const ref = useRef<HTMLInputElement>(null);
    const kursor = useRef<number | null>(null);
    const [teks, setTeks] = useState("");
    // Teks ketikan dipertahankan selama nilainya sama, supaya "1.000," tidak kehilangan komanya
    const tampil = Number(bacaRupiah(teks)) === Number(value) && (teks !== "" || value === "") ? teks : formatRupiah(value);

    useLayoutEffect(() => {
        if (kursor.current === null || !ref.current) return;
        let posisi = tampil ? 3 : 0;
        for (let n = kursor.current; n > 0 && posisi < tampil.length; posisi++) if (tampil[posisi] !== ".") n--;
        ref.current.setSelectionRange(posisi, posisi);
        kursor.current = null;
    });

    useLayoutEffect(() => {
        ref.current?.setCustomValidity(value !== "" && Number(value) < min ? `Isi minimal ${formatRupiah(min)}.` : "");
    }, [value, min]);

    const pasang = (nilai: string, komaDiUjung = false) => {
        setTeks(formatRupiah(nilai) + (komaDiUjung ? "," : ""));
        onChange(nilai);
    };

    return (
        <input
            placeholder="Rp 0"
            {...sisa}
            ref={ref}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={tampil}
            onChange={(e) => {
                const isi = e.target.value;
                const kiri = isi.slice(0, e.target.selectionStart ?? isi.length).replace(/[^\d,]/g, "");
                kursor.current = kiri.length;
                pasang(bacaRupiah(isi), /^[^,]*,$/.test(isi));
            }}
            onPaste={(e) => {
                const { selectionStart, selectionEnd, value: isi } = e.currentTarget;
                // Tempelan di tengah angka diperlakukan seperti ketikan biasa
                if (isi && !(selectionStart === 0 && selectionEnd === isi.length)) return;
                e.preventDefault();
                const nilai = bacaTempelan(e.clipboardData.getData("text"));
                if (!nilai || e.currentTarget.readOnly) return;
                kursor.current = nilai.length;
                pasang(nilai);
            }}
        />
    );
}
