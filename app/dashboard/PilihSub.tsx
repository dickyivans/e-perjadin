import CariSub from "./CariSub";

export const kontrol = "min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-900";

interface Props {
    tahun: number;
    sub?: { id: number };
    daftarTahun: number[];
    daftarSub: { id: number; nama: string; kodeKegiatan: string }[];
    /** Pilihan tambahan milik halaman, sebelum tombol Terapkan */
    children?: React.ReactNode;
}

/** Pemilih tahun dan satu sub kegiatan; dikirim sebagai ?tahun=&sub= ke halaman yang sama. */
export default function PilihSub({ tahun, sub, daftarTahun, daftarSub, children }: Props) {
    return (
        <form key={`${tahun}|${sub?.id}`} className={`grid grid-cols-1 gap-3 rounded-lg bg-white p-4 print:hidden ${children ? "md:grid-cols-[8rem_1fr_14rem_auto]" : "md:grid-cols-[8rem_1fr_auto]"}`}>
            <select name="tahun" aria-label="Tahun anggaran" defaultValue={tahun} className={kontrol}>
                {daftarTahun.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <CariSub awal={sub?.id} daftarSub={daftarSub} />
            {children}
            <button type="submit" className="min-h-11 rounded-md bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-700">Terapkan</button>
        </form>
    );
}
