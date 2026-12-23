"use client";

import { useState } from "react";
import Pilih from "./pengajuan/baru/Pilih";

export interface PilihanSub { id: number; nama: string; kodeKegiatan: string; pagu: number; sisa: number }

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

/** Pilihan sub kegiatan dengan pencarian, dikirim sebagai isian "sub" milik form di luarnya. */
export default function CariSub({ awal, daftarSub }: { awal?: number; daftarSub: PilihanSub[] }) {
    const [sub, setSub] = useState(awal?.toString() ?? "");
    return (
        <div className="min-w-0">
            <input type="hidden" name="sub" value={sub} />
            <Pilih label="Sub kegiatan" tanpaLabel kosong={daftarSub.length ? "Pilih sub kegiatan" : "Belum ada sub kegiatan"} nilai={sub} onPilih={setSub}
                opsi={daftarSub.map((s) => ({ id: s.id.toString(), nama: s.nama, ket: s.kodeKegiatan, angka: [["Pagu", rupiah(s.pagu)], ["Sisa", rupiah(s.sisa)]] }))} />
        </div>
    );
}
