"use client";

import { useState } from "react";
import Pilih from "./pengajuan/baru/Pilih";

export interface PilihanSub { id: number; nama: string; kodeKegiatan: string; bidangId: number; pagu: number; sisa: number }

interface Props {
    awal?: number;
    daftarSub: PilihanSub[];
    bidangId?: number;
    daftarBidang: { id: number; nama: string; ket: string }[];
    /** Halaman daftar: tambah pilihan "Semua bidang" dan "Semua sub kegiatan" */
    bolehSemua?: boolean;
    /** Kontrol yang letaknya di antara bidang dan sub kegiatan */
    children?: React.ReactNode;
}

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

/** Pilihan bidang yang menyaring pilihan sub kegiatan, dikirim sebagai isian "bidang" dan "sub" milik form di luarnya. */
export default function CariSub({ awal, daftarSub, bidangId, daftarBidang, bolehSemua, children }: Props) {
    const [sub, setSub] = useState(awal?.toString() ?? "");
    const [bidang, setBidang] = useState(bidangId?.toString() ?? "semua");
    const milik = daftarSub.filter((s) => (bolehSemua && bidang === "semua") || s.bidangId.toString() === bidang);
    const gantiBidang = (id: string) => {
        setBidang(id);
        setSub(bolehSemua ? "" : daftarSub.find((s) => s.bidangId.toString() === id)?.id.toString() ?? "");
    };
    return (
        <>
            {daftarBidang.length > 1 && (
                <div className="min-w-0">
                    <input type="hidden" name="bidang" value={bidang} />
                    <Pilih label="Bidang" tanpaLabel kosong="Pilih bidang" nilai={bidang} onPilih={gantiBidang}
                        opsi={[...(bolehSemua ? [{ id: "semua", nama: "Semua bidang" }] : []), ...daftarBidang.map((b) => ({ ...b, id: b.id.toString() }))]} />
                </div>
            )}
            {children}
            <div className="min-w-0">
                <input type="hidden" name="sub" value={sub} />
                <Pilih label="Sub kegiatan" tanpaLabel kosong={milik.length ? "Pilih sub kegiatan" : "Belum ada sub kegiatan"} nilai={sub} onPilih={setSub}
                    opsi={[
                        ...(bolehSemua ? [{ id: "", nama: "Semua sub kegiatan" }] : []),
                        ...milik.map((s) => ({ id: s.id.toString(), nama: s.nama, ket: s.kodeKegiatan, angka: [["Pagu", rupiah(s.pagu)], ["Sisa", rupiah(s.sisa)]] as [string, string][] })),
                    ]} />
            </div>
        </>
    );
}
