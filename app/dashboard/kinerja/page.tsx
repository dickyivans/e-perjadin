import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { BULAN } from "@/lib/rencanaKas";
import { pilihSub, sesiBelanja } from "../belanja/data";
import PilihSub from "../PilihSub";
import FormLaporan from "./FormLaporan";
import FormTarget from "./FormTarget";

const INDIKATOR = {
    id: true, nama: true, satuan: true, target: true, capaian: { orderBy: { bulan: "asc" }, select: { bulan: true, nilai: true } },
} satisfies Prisma.IndikatorKinerjaSelect;

const desimal = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
const persen = (n: number | null) => (n === null ? "-" : `${desimal(n)}%`);

export default async function KinerjaPage({ searchParams }: { searchParams: Promise<{ tahun?: string; sub?: string }> }) {
    const [{ boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const { tahun, sub, daftarSub, daftarTahun } = await pilihSub(boleh, params);
    return (
        <div className="mx-auto max-w-layar space-y-4">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Kinerja</h1>
                <p className="text-sm text-slate-600">Target dan realisasi fisik, capaian indikator, serta kendala tiap bulan.</p>
            </div>
            <PilihSub tahun={tahun} sub={sub} daftarTahun={daftarTahun} daftarSub={daftarSub} />
            {sub ? <IsiKinerja key={sub.id} id={sub.id} tahun={tahun} pagu={Number(sub.paguAnggaran)} /> : (
                <div className="rounded-lg bg-white px-6 py-16 text-center text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">Belum ada sub kegiatan tahun {tahun}</p>
                    <p className="mt-1">Superadmin menambahkannya di Master Data, Sub Kegiatan.</p>
                </div>
            )}
        </div>
    );
}

async function IsiKinerja({ id, tahun, pagu }: { id: number; tahun: number; pagu: number }) {
    const [bulanan, indikatorDb, belanja, perjadin] = await Promise.all([
        prisma.kinerjaBulanan.findMany({ where: { subKegiatanId: id } }),
        prisma.indikatorKinerja.findMany({ where: { subKegiatanId: id }, orderBy: { id: "asc" }, select: INDIKATOR }) as unknown as
            Promise<Prisma.IndikatorKinerjaGetPayload<{ select: typeof INDIKATOR }>[]>,
        prisma.belanja.findMany({ where: { rekening: { subKegiatanId: id } }, select: { tanggal: true, jumlah: true } }),
        prisma.pengajuan.findMany({ where: { subKegiatanId: id, status: "PENCAIRAN" }, select: { tglMulai: true, totalBiayaRiil: true } }),
    ]);

    const keuangan = BULAN.map(() => 0);
    for (const b of belanja) keuangan[b.tanggal.getUTCMonth()] += Number(b.jumlah);
    // Tanggal cair perjalanan dinas tidak dicatat, jadi dihitung di bulan berangkat
    for (const p of perjadin) keuangan[p.tglMulai.getUTCMonth()] += Number(p.totalBiayaRiil ?? 0);

    const kini = new Date();
    // Bulan terakhir yang sudah berjalan; 0 bila tahun anggarannya belum mulai
    const berjalan = tahun < kini.getFullYear() ? 12 : tahun > kini.getFullYear() ? 0 : kini.getMonth() + 1;
    const nilai = (d: unknown) => (d == null ? null : Number(d));
    const bulan = BULAN.map((nama, i) => {
        const b = bulanan.find((x) => x.bulan === i + 1);
        const target = nilai(b?.targetFisik), realisasi = nilai(b?.realisasiFisik);
        return {
            nama, target, realisasi,
            deviasi: target === null || realisasi === null ? null : Math.round((realisasi - target) * 100) / 100,
            keuangan: pagu > 0 && i < berjalan ? (keuangan.slice(0, i + 1).reduce((t, n) => t + n, 0) / pagu) * 100 : null,
            kendala: b?.kendala ?? "", tindakLanjut: b?.tindakLanjut ?? "",
        };
    });
    const indikator = indikatorDb.map((i) => ({
        id: i.id, nama: i.nama, satuan: i.satuan, target: Number(i.target),
        capaian: i.capaian.map((c) => ({ bulan: c.bulan, nilai: Number(c.nilai) })),
    }));
    const sudahAdaTarget = indikator.length > 0 || bulan.some((b) => b.target !== null);

    return (
        <>
            {indikator.length > 0 && (
                <section aria-labelledby="judul-indikator" className="rounded-lg bg-white p-5">
                    <h2 id="judul-indikator" className="text-base font-semibold text-slate-900">Capaian indikator</h2>
                    <ul className="mt-2 divide-y divide-slate-100">
                        {indikator.map((i) => {
                            const akhir = i.capaian.at(-1);
                            return (
                                <li key={i.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                                    <span className="text-sm font-semibold text-slate-900">{i.nama}</span>
                                    <span className="text-sm tabular-nums text-slate-700 sm:text-right">
                                        <span className="font-bold text-slate-900">{desimal(akhir?.nilai ?? 0)}</span> dari {desimal(i.target)} {i.satuan} ({desimal(((akhir?.nilai ?? 0) / i.target) * 100)}%)
                                        <span className="block text-xs text-slate-600">{akhir ? `Sampai ${BULAN[akhir.bulan - 1]}` : "Belum dilaporkan"}</span>
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}

            <section aria-labelledby="judul-bulanan" className="rounded-lg bg-white p-5">
                <h2 id="judul-bulanan" className="text-base font-semibold text-slate-900">Kemajuan per bulan</h2>
                <p className="mb-3 text-sm text-slate-600">Semua persen kumulatif sejak Januari. Keuangan dihitung otomatis dari realisasi terhadap pagu.</p>
                <table className="w-full text-right text-xs tabular-nums sm:text-sm">
                    <thead className="bg-slate-100 text-xs text-slate-700">
                        <tr>
                            <th scope="col" className="px-2 py-2.5 text-left font-semibold sm:px-3">Bulan</th>
                            <th scope="col" className="px-2 py-2.5 font-semibold sm:px-3">Target fisik</th>
                            <th scope="col" className="px-2 py-2.5 font-semibold sm:px-3">Realisasi fisik</th>
                            <th scope="col" className="px-2 py-2.5 font-semibold sm:px-3">Keuangan</th>
                            <th scope="col" className="hidden w-2/5 px-3 py-2.5 text-left font-semibold lg:table-cell">Kendala dan tindak lanjut</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 align-top text-slate-700">
                        {bulan.map((b) => (
                            <tr key={b.nama}>
                                <th scope="row" className="px-2 py-2.5 text-left font-semibold text-slate-900 sm:px-3">{b.nama}</th>
                                <td className="px-2 py-2.5 sm:px-3">{persen(b.target)}</td>
                                <td className="px-2 py-2.5 sm:px-3">
                                    {persen(b.realisasi)}
                                    {b.deviasi !== null && b.deviasi < 0 && <span className="block text-xs font-semibold text-red-700">Kurang {desimal(-b.deviasi)}</span>}
                                </td>
                                <td className="px-2 py-2.5 sm:px-3">{persen(b.keuangan)}</td>
                                <td className="hidden break-words px-3 py-2.5 text-left lg:table-cell">
                                    {b.kendala && <p className="whitespace-pre-line">{b.kendala}</p>}
                                    {b.tindakLanjut && <p className="mt-1 whitespace-pre-line"><span className="font-semibold text-slate-900">Tindak lanjut:</span> {b.tindakLanjut}</p>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <FormLaporan subKegiatanId={id} bulanAwal={berjalan || 1} bulan={bulan} indikator={indikator} />
            <FormTarget
                subKegiatanId={id}
                terbuka={!sudahAdaTarget}
                fisik={bulan.map((b) => b.target?.toString() ?? "")}
                indikator={indikator.map(({ id, nama, satuan, target, capaian }) => ({ id, nama, satuan, target: target.toString(), adaCapaian: capaian.length > 0 }))}
            />
        </>
    );
}
