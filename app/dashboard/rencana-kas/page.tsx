import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { tahunValid } from "@/lib/anggaran";
import { BULAN } from "@/lib/rencanaKas";
import { sesiBelanja } from "../belanja/data";
import FormRencanaKas from "./FormRencanaKas";

const REKENING = {
    id: true, kode: true, uraian: true, pagu: true,
    rencanaKas: { select: { bulan: true, jumlah: true } },
    belanja: { select: { tanggal: true, jumlah: true } },
    pengajuan: { where: { status: "PENCAIRAN" }, select: { tglMulai: true, totalBiayaRiil: true } },
} satisfies Prisma.RekeningBelanjaSelect;

export default async function RencanaKasPage({ searchParams }: { searchParams: Promise<{ tahun?: string; sub?: string }> }) {
    const [{ boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const tahunIni = new Date().getFullYear();
    const tahun = tahunValid(params.tahun) ? Number(params.tahun) : tahunIni;

    const semuaSub = await prisma.subKegiatan.findMany({ where: boleh, orderBy: { nama: "asc" }, select: { id: true, nama: true, tahun: true } });
    const daftarSub = semuaSub.filter((s) => s.tahun === tahun);
    const sub = daftarSub.find((s) => s.id === Number(params.sub)) ?? daftarSub[0];
    const daftarTahun = [...new Set([tahunIni, tahun, ...semuaSub.map((s) => s.tahun)])].sort();

    const [rekening, tanpaRekening] = sub
        ? await Promise.all([
            prisma.rekeningBelanja.findMany({ where: { subKegiatanId: sub.id }, orderBy: { kode: "asc" }, select: REKENING }) as unknown as
                Promise<Prisma.RekeningBelanjaGetPayload<{ select: typeof REKENING }>[]>,
            prisma.pengajuan.aggregate({ where: { subKegiatanId: sub.id, status: "PENCAIRAN", rekeningId: null }, _sum: { totalBiayaRiil: true } }),
        ])
        : [[], null];

    const baris = rekening.map((r) => {
        const rencana = BULAN.map(() => 0);
        const realisasi = BULAN.map(() => 0);
        for (const k of r.rencanaKas) rencana[k.bulan - 1] = Number(k.jumlah);
        for (const b of r.belanja) realisasi[b.tanggal.getUTCMonth()] += Number(b.jumlah);
        // Tanggal cair perjalanan dinas tidak dicatat, jadi dihitung di bulan berangkat
        for (const p of r.pengajuan) realisasi[p.tglMulai.getUTCMonth()] += Number(p.totalBiayaRiil ?? 0);
        return { id: r.id, kode: r.kode, uraian: r.uraian, pagu: Number(r.pagu), rencana, realisasi };
    });
    const belumBerekening = Number(tanpaRekening?._sum.totalBiayaRiil ?? 0);
    const kontrol = "min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-900";

    return (
        <div className="mx-auto max-w-7xl space-y-4">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Rencana Kas</h1>
                <p className="text-sm text-slate-600">Rencana penarikan per bulan untuk tiap rekening, dibandingkan dengan realisasinya.</p>
            </div>

            <form key={`${tahun}|${sub?.id}`} className="grid grid-cols-1 gap-3 rounded-lg bg-white p-4 md:grid-cols-[8rem_1fr_auto]">
                <select name="tahun" aria-label="Tahun anggaran" defaultValue={tahun} className={kontrol}>
                    {daftarTahun.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select name="sub" aria-label="Sub kegiatan" defaultValue={sub?.id} className={kontrol}>
                    {daftarSub.length === 0 && <option value="">Belum ada sub kegiatan</option>}
                    {daftarSub.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
                </select>
                <button type="submit" className="min-h-11 rounded-md bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-700">Terapkan</button>
            </form>

            {belumBerekening > 0 && (
                <p className="rounded-lg bg-amber-50 px-5 py-4 text-sm text-amber-900">
                    Realisasi perjalanan dinas Rp {belumBerekening.toLocaleString("id-ID")} belum punya rekening, jadi belum terhitung di sini. Pilih rekeningnya lewat Edit di pengajuan terkait.
                </p>
            )}

            {sub && baris.length > 0 ? (
                <FormRencanaKas key={sub.id} subKegiatanId={sub.id} rekening={baris} />
            ) : (
                <div className="rounded-lg bg-white px-6 py-16 text-center text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">{sub ? "Rincian DPA belum diisi" : `Belum ada sub kegiatan tahun ${tahun}`}</p>
                    <p className="mt-1">Superadmin mengisinya di Master Data, Sub Kegiatan{sub && ", Rincian DPA"}.</p>
                </div>
            )}
        </div>
    );
}
