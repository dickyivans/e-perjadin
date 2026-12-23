import type { pilihSub } from "./belanja/data";
import CariSub from "./CariSub";

export const kontrol = "min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-900";

interface Props {
    pilihan: Awaited<ReturnType<typeof pilihSub>>;
    /** Pilihan tambahan milik halaman, sebelum tombol Terapkan */
    children?: React.ReactNode;
}

/** Pemilih bidang, tahun, dan sub kegiatan; dikirim sebagai ?bidang=&tahun=&sub= ke halaman yang sama. */
export default function PilihSub({ pilihan: { tahun, sub, daftarTahun, daftarSub, bidangId, daftarBidang, bolehSemua }, children }: Props) {
    const kolom = daftarBidang.length > 1
        ? `md:grid-cols-2 ${children ? "xl:grid-cols-[minmax(17.5rem,2fr)_7rem_3fr_12rem_auto]" : "xl:grid-cols-[minmax(16rem,2fr)_8rem_3fr_auto]"}`
        : children ? "md:grid-cols-[8rem_1fr_14rem_auto]" : "md:grid-cols-[8rem_1fr_auto]";
    return (
        <form key={`${tahun}|${sub?.id}|${bidangId}`} className={`grid grid-cols-1 items-center gap-3 rounded-lg bg-white p-4 print:hidden ${kolom}`}>
            <CariSub awal={sub?.id} daftarSub={daftarSub} bidangId={bidangId} daftarBidang={daftarBidang} bolehSemua={bolehSemua}>
                <select name="tahun" aria-label="Tahun anggaran" defaultValue={tahun} className={kontrol}>
                    {daftarTahun.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
            </CariSub>
            {children}
            <button type="submit" className="min-h-11 rounded-md bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-700">Terapkan</button>
        </form>
    );
}
