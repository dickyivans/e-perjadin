import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Paperclip, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { tahunValid } from "@/lib/anggaran";
import { sesiBelanja } from "./data";

const PER_HALAMAN = 20;
const rupiah = (n: unknown) => `Rp ${Number(n ?? 0).toLocaleString("id-ID")}`;
const tanggal = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const KOLOM = {
    id: true, tanggal: true, uraian: true, penerima: true, metode: true, jumlah: true, urlBukti: true,
    rekening: { select: { kode: true, uraian: true } },
} satisfies Prisma.BelanjaSelect;

export default async function DaftarBelanjaPage({ searchParams }: { searchParams: Promise<{ tahun?: string; sub?: string; q?: string; page?: string }> }) {
    const [{ boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const tahunIni = new Date().getFullYear();
    const tahun = tahunValid(params.tahun) ? Number(params.tahun) : tahunIni;
    const subId = Number(params.sub) || undefined;
    const q = params.q?.trim();
    const halaman = Math.max(1, Math.floor(Number(params.page)) || 1);

    const where: Prisma.BelanjaWhereInput = {
        rekening: { subKegiatan: { AND: [boleh, { tahun, id: subId }] } },
        ...(q && {
            OR: [
                { uraian: { contains: q, mode: "insensitive" } },
                { penerima: { contains: q, mode: "insensitive" } },
                { noBukti: { contains: q, mode: "insensitive" } },
                { rekening: { kode: { contains: q } } },
            ],
        }),
    };
    const [belanja, total, daftarSub] = await Promise.all([
        prisma.belanja.findMany({ where, orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }], take: PER_HALAMAN, skip: (halaman - 1) * PER_HALAMAN, select: KOLOM }) as unknown as
            Promise<Prisma.BelanjaGetPayload<{ select: typeof KOLOM }>[]>,
        prisma.belanja.aggregate({ where, _count: true, _sum: { jumlah: true, ppn: true, pph: true } }),
        prisma.subKegiatan.findMany({ where: boleh, orderBy: { nama: "asc" }, select: { id: true, nama: true, tahun: true } }),
    ]);

    const jumlahHalaman = Math.ceil(total._count / PER_HALAMAN);
    const daftarTahun = [...new Set([tahunIni, tahun, ...daftarSub.map((s) => s.tahun)])].sort();
    const url = (page: number) => `?${new URLSearchParams({ tahun: tahun.toString(), ...(subId && { sub: subId.toString() }), ...(q && { q }), page: page.toString() })}`;
    const kontrol = "min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-900";
    const tombol = "inline-flex size-11 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100";

    return (
        <div className="mx-auto max-w-7xl space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Belanja</h1>
                    <p className="text-sm text-slate-600">Semua belanja selain perjalanan dinas: ATK, makan minum, honor, jasa, dan modal.</p>
                </div>
                <Link href="/dashboard/belanja/baru" prefetch={false} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700">
                    <Plus className="size-4" aria-hidden="true" /> Catat belanja
                </Link>
            </div>

            <form key={`${tahun}|${subId}|${q}`} className="grid grid-cols-1 gap-3 rounded-lg bg-white p-4 md:grid-cols-[8rem_1fr_1fr_auto]">
                <select name="tahun" aria-label="Tahun anggaran" defaultValue={tahun} className={kontrol}>
                    {daftarTahun.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select name="sub" aria-label="Sub kegiatan" defaultValue={subId ?? ""} className={kontrol}>
                    <option value="">Semua sub kegiatan</option>
                    {daftarSub.filter((s) => s.tahun === tahun).map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
                </select>
                <input name="q" type="search" aria-label="Cari belanja" placeholder="Cari uraian, penerima, nomor bukti, kode" defaultValue={q} className={kontrol} />
                <button type="submit" className="min-h-11 rounded-md bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-700">Terapkan</button>
            </form>

            <dl className="grid grid-cols-1 gap-x-8 gap-y-2 rounded-lg bg-white px-5 py-4 sm:grid-cols-3">
                {[["Total belanja", total._sum.jumlah], ["PPN dipungut", total._sum.ppn], ["PPh dipotong", total._sum.pph]].map(([label, nilai]) => (
                    <div key={String(label)} className="flex items-baseline justify-between gap-3 sm:block">
                        <dt className="text-xs text-slate-600">{String(label)}</dt>
                        <dd className="text-lg font-bold tabular-nums text-slate-900">{rupiah(nilai)}</dd>
                    </div>
                ))}
            </dl>

            <div className="overflow-hidden rounded-lg bg-white">
                {belanja.length === 0 ? (
                    <div className="px-6 py-16 text-center text-sm text-slate-600">
                        <p className="font-semibold text-slate-900">{q || subId ? "Tidak ada yang cocok dengan filter" : `Belum ada belanja tahun ${tahun}`}</p>
                        <p className="mt-1">{q || subId ? "Ubah kata kunci atau sub kegiatan." : "Belanja yang dicatat langsung mengurangi sisa rekeningnya."}</p>
                    </div>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-100 text-xs text-slate-700">
                            <tr>
                                <th scope="col" className="px-5 py-3 font-semibold">Belanja</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold lg:table-cell">Rekening</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">Tanggal</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">Bayar</th>
                                <th scope="col" className="px-5 py-3 text-right font-semibold">Jumlah</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {belanja.map((b) => (
                                <tr key={b.id} className="relative transition-colors hover:bg-slate-50">
                                    <td className="px-5 py-4">
                                        <Link href={`/dashboard/belanja/${b.id}`} prefetch={false} className="line-clamp-2 font-semibold text-slate-900 after:absolute after:inset-0 hover:text-brand-700">{b.uraian}</Link>
                                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                                            {b.penerima} {b.urlBukti && <Paperclip className="size-3.5 shrink-0" role="img" aria-label="Ada bukti" />}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-600 md:hidden">{tanggal(b.tanggal)}, {b.metode}</p>
                                    </td>
                                    <td className="hidden px-5 py-4 text-slate-700 lg:table-cell">
                                        {b.rekening.uraian}
                                        <span className="block text-xs text-slate-600">{b.rekening.kode}</span>
                                    </td>
                                    <td className="hidden whitespace-nowrap px-5 py-4 text-slate-700 md:table-cell">{tanggal(b.tanggal)}</td>
                                    <td className="hidden px-5 py-4 md:table-cell"><span className="rounded-sm bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">{b.metode}</span></td>
                                    <td className="whitespace-nowrap px-5 py-4 text-right font-semibold tabular-nums text-slate-900">{rupiah(b.jumlah)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {jumlahHalaman > 1 && (
                    <nav aria-label="Halaman" className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
                        {halaman > 1 && <Link href={url(halaman - 1)} prefetch={false} aria-label="Halaman sebelumnya" className={tombol}><ChevronLeft className="size-4" /></Link>}
                        Halaman {halaman} dari {jumlahHalaman}
                        {halaman < jumlahHalaman && <Link href={url(halaman + 1)} prefetch={false} aria-label="Halaman berikutnya" className={tombol}><ChevronRight className="size-4" /></Link>}
                    </nav>
                )}
            </div>
        </div>
    );
}
