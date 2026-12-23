"use client";

import { useState } from "react";
import Pilih from "./pengajuan/baru/Pilih";

/** Pilihan sub kegiatan dengan pencarian, dikirim sebagai isian "sub" milik form di luarnya. */
export default function CariSub({ awal, daftarSub }: { awal?: number; daftarSub: { id: number; nama: string; kodeKegiatan: string }[] }) {
    const [sub, setSub] = useState(awal?.toString() ?? "");
    return (
        <div className="min-w-0">
            <input type="hidden" name="sub" value={sub} />
            <Pilih label="Sub kegiatan" tanpaLabel kosong={daftarSub.length ? "Pilih sub kegiatan" : "Belum ada sub kegiatan"} nilai={sub} onPilih={setSub}
                opsi={daftarSub.map((s) => ({ id: s.id.toString(), nama: s.nama, ket: s.kodeKegiatan }))} />
        </div>
    );
}
