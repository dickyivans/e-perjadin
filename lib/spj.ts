export type JenisSpj = "belanja" | "perjadin" | "pengadaan";

interface Syarat {
    nama: string;
    /** Berkas yang sudah diunggah di halaman lain (form belanja, pengajuan) */
    url?: string | null;
}
interface BarisBerkas {
    nama: string;
    url: string | null;
    tidakPerlu: boolean;
}
export interface ItemSpj extends BarisBerkas {
    /** Ditambahkan sendiri, bukan syarat bawaan */
    tambahan: boolean;
    /** Berkasnya berasal dari halaman lain, jadi digantinya juga di sana */
    dariHalamanLain: boolean;
}

/** Syarat bawaan belanja; pajak, LS, dan kontrak menambah berkasnya sendiri. */
export function syaratBelanja(b: { metode: string; ppn: unknown; pph: unknown; urlBukti: string | null; pengadaan?: { urlKontrak: string | null; urlBast: string | null } | null }): Syarat[] {
    return [
        { nama: "Nota atau bukti belanja", url: b.urlBukti },
        { nama: "Kuitansi bertanda tangan" },
        ...(b.metode === "LS" || b.pengadaan ? [{ nama: "Surat pesanan atau kontrak", url: b.pengadaan?.urlKontrak }, { nama: "Berita acara serah terima", url: b.pengadaan?.urlBast }] : []),
        ...(Number(b.ppn) > 0 ? [{ nama: "Faktur pajak dan bukti setor PPN" }] : []),
        ...(Number(b.pph) > 0 ? [{ nama: "Bukti potong atau setor PPh" }] : []),
    ];
}

export function syaratPerjadin(p: { urlSuratTugas: string | null; urlSPPD: string | null; urlLaporan: string | null; urlBuktiKuitansi: string | null }): Syarat[] {
    return [
        { nama: "Surat tugas", url: p.urlSuratTugas },
        { nama: "SPPD bertanda tangan", url: p.urlSPPD },
        { nama: "Laporan perjalanan", url: p.urlLaporan },
        { nama: "Kuitansi dan bukti biaya", url: p.urlBuktiKuitansi },
    ];
}

/** Arsip satu paket; paket e-purchasing menambah dokumen persiapannya. */
export function syaratPengadaan(p: { metode: string; urlKontrak: string | null; urlBast: string | null }): Syarat[] {
    return [
        { nama: "Detail paket RUP" },
        { nama: "DPA atau DPPA" },
        ...(p.metode === "E-purchasing" ? ["Nota dinas", "Surat permohonan", "Spesifikasi teknis", "BA pemilihan", "Kertas kerja", "Tangkapan layar harga katalog"] : []).map((nama) => ({ nama })),
        { nama: "Surat pesanan atau kontrak", url: p.urlKontrak },
        { nama: "Berita acara serah terima", url: p.urlBast },
        { nama: "Lembar penilaian penyedia" },
    ];
}

/** Gabungkan syarat bawaan dengan berkas tersimpan. Berkas tersimpan didahulukan. */
export function susunBerkas(syarat: Syarat[], tersimpan: BarisBerkas[]) {
    const item: ItemSpj[] = syarat.map((s) => {
        const baris = tersimpan.find((t) => t.nama === s.nama);
        const url = baris?.url || s.url || null;
        return { nama: s.nama, url, tidakPerlu: !url && !!baris?.tidakPerlu, tambahan: false, dariHalamanLain: !baris?.url && !!s.url };
    });
    for (const t of tersimpan) {
        if (syarat.some((s) => s.nama === t.nama)) continue;
        // Syarat bawaan yang tidak berlaku lagi (misalnya LS diganti GU) tetap tampil bila berkasnya ada
        if (t.tidakPerlu && !t.url) continue;
        item.push({ nama: t.nama, url: t.url, tidakPerlu: false, tambahan: true, dariHalamanLain: false });
    }
    const kurang = item.filter((i) => !i.url && !i.tidakPerlu).map((i) => i.nama);
    return { item, kurang, lengkap: kurang.length === 0 };
}
