import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { BULAN } from "@/lib/rencanaKas";
import { pilihSub, sesiBelanja } from "../belanja/data";
import PilihSub from "../PilihSub";
import FormRencanaKas from "./FormRencanaKas";

const REKENING = {
    id: true, kode: true, uraian: true, pagu: true,
    rencanaKas: { select: { bulan: true, jumlah: true } },
    belanja: { select: { tanggal: true, jumlah: true } },
    pengajuan: { where: { status: "PENCAIRAN" }, select: { tglMulai: true, totalBiayaRiil: true } },
} satisfies Prisma.RekeningBelanjaSelect;

export default async function RencanaKasPage({ searchParams }: { searchParams: Promise<{ tahun?: string; sub?: string }> }) {
    const [{ boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const { tahun, sub, daftarSub, daftarTahun } = await pilihSub(boleh, params);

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

    return (
        <div className="mx-auto max-w-7xl space-y-4">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Rencana Kas</h1>
                <p className="text-sm text-slate-600">Rencana penarikan per bulan untuk tiap rekening, dibandingkan dengan realisasinya.</p>
            </div>

            <PilihSub tahun={tahun} sub={sub} daftarTahun={daftarTahun} daftarSub={daftarSub} />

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
