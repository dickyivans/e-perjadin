// app/dashboard/page.tsx
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Plane, Wallet } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession, lingkupSubKegiatan, ROLE_PENYETUJU } from "@/lib/auth";
import { pilihTahun } from "@/lib/anggaran";
import { getDisplayStatus, STATUS_GUGUR, whereDisplayStatus } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import RingkasanKeuangan from "./RingkasanKeuangan";
import { KerangkaKeuangan } from "@/components/Kerangka";
import Strip from "./Strip";

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
const persen = (pakai: number, pagu: number) => (pagu > 0 ? (pakai / pagu) * 100 : 0);
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const TINDAKAN = {
    id: true, uraianKegiatan: true, status: true, tglMulai: true, tglSelesai: true, urlLaporan: true,
    tujuan: { select: { namaKota: true } },
} satisfies Prisma.PengajuanSelect;

const pilihBidang = (tahun: number) => ({
    nama: true,
    subKegiatan: { where: { tahun }, orderBy: { nama: "asc" }, select: { nama: true, kodeKegiatan: true, paguAnggaran: true, paguTerpakai: true } },
}) satisfies Prisma.BidangSelect;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ tahun?: string }> }) {
    const session = await getSession();
    if (!session) redirect("/login?expired=1");

    const [diminta, adaTahun] = await Promise.all([
        searchParams,
        prisma.subKegiatan.findMany({ distinct: ["tahun"], select: { tahun: true } }),
    ]);
    const { tahun, daftarTahun } = pilihTahun(diminta.tahun, adaTahun.map((s) => s.tahun));
    const isUpperAdmin = session.role === "ADMIN_DINAS" || session.role === "SUPERADMIN";

    const where: Prisma.PengajuanWhereInput = isUpperAdmin
        ? { perangkatDaerahId: session.perangkatDaerahId }
        : session.role === "ADMIN_BIDANG" && session.bidangId
            ? { subKegiatan: { bidangId: session.bidangId } }
            : { pegawai: { some: { pegawaiNip: session.nip } } };

    // Query Prisma baru jalan saat di-await, jadi ketiganya tetap paralel di Promise.all
    const qPengajuan = prisma.pengajuan.findMany({
            where: { AND: [where, { subKegiatan: { tahun } }] },
            select: { status: true, tglMulai: true, tglSelesai: true, urlLaporan: true },
        });
    const qTindakan = prisma.pengajuan.findMany({
            where: {
                AND: [where, {
                    OR: [whereDisplayStatus("PENGAJUAN"), whereDisplayStatus("PELAPORAN")],
                }],
            },
            orderBy: { tglMulai: "asc" },
            take: 6,
            select: TINDAKAN,
        }) as unknown as Promise<Prisma.PengajuanGetPayload<{ select: typeof TINDAKAN }>[]>;
    const qBidang = prisma.bidang.findMany({
            where: isUpperAdmin ? { perangkatDaerahId: session.perangkatDaerahId } : { id: session.bidangId ?? 0 },
            orderBy: { nama: "asc" },
            select: pilihBidang(tahun),
        }) as unknown as Promise<Prisma.BidangGetPayload<{ select: ReturnType<typeof pilihBidang> }>[]>;
    const [pengajuan, tindakan, bidang] = await Promise.all([qPengajuan, qTindakan, qBidang]);

    const perSub = bidang.flatMap((b) => b.subKegiatan.map((s) => ({
        nama: s.nama,
        kode: isUpperAdmin ? `${s.kodeKegiatan}, ${b.nama}` : s.kodeKegiatan,
        pagu: Number(s.paguAnggaran),
        pakai: Number(s.paguTerpakai),
    })));
    // Admin dinas melihat per bidang dan per sub kegiatan, admin bidang hanya per sub kegiatan
    const baris = isUpperAdmin
        ? bidang.map((b) => ({
            nama: b.nama,
            kode: `${b.subKegiatan.length} sub kegiatan`,
            pagu: b.subKegiatan.reduce((t, s) => t + Number(s.paguAnggaran), 0),
            pakai: b.subKegiatan.reduce((t, s) => t + Number(s.paguTerpakai), 0),
        }))
        : perSub;

    const totalPagu = baris.reduce((t, b) => t + b.pagu, 0);
    const totalPakai = baris.reduce((t, b) => t + b.pakai, 0);
    const serapan = persen(totalPakai, totalPagu);

    const jumlah: Record<string, number> = {};
    const perBulan = BULAN.map((nama) => ({ nama, selesai: 0, lainnya: 0 }));
    for (const p of pengajuan) {
        const status = getDisplayStatus(p);
        jumlah[status] = (jumlah[status] ?? 0) + 1;
        if (!STATUS_GUGUR.includes(status) && p.tglMulai.getFullYear() === tahun) {
            perBulan[p.tglMulai.getMonth()][status === "PENCAIRAN" ? "selesai" : "lainnya"]++;
        }
    }
    const puncak = Math.max(1, ...perBulan.map((b) => b.selesai + b.lainnya));

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-slate-900">
                    {isUpperAdmin ? "Ringkasan Dinas" : `Ringkasan ${bidang[0]?.nama ?? ""}`}
                </h1>
                <nav aria-label="Tahun anggaran" className="flex flex-wrap gap-2">
                    {daftarTahun.map((t) => (
                        <Link
                            key={t}
                            href={`/dashboard?tahun=${t}`}
                            prefetch={false}
                            aria-current={t === tahun ? "page" : undefined}
                            className={`inline-flex min-h-11 items-center rounded-md px-5 text-sm font-semibold ${t === tahun ? "bg-brand-600 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                        >
                            {t}
                        </Link>
                    ))}
                </nav>
            </div>

            <div className="grid gap-4 min-[2200px]:grid-cols-2">
            <section aria-labelledby="judul-perjalanan" className="flex min-w-0 flex-col gap-4">
                <Strip id="judul-perjalanan" icon={Plane} judul="Perjalanan Dinas" metrik={[
                    ...(jumlah.PENGAJUAN ? [["Pengajuan", jumlah.PENGAJUAN] as [string, number]] : []), // data lama
                    ["Aktif", jumlah.PERJALANAN_DINAS ?? 0],
                    ["Perlu laporan", jumlah.PELAPORAN ?? 0],
                    ["Selesai", jumlah.PENCAIRAN ?? 0],
                    ["Ditolak atau batal", (jumlah.DITOLAK ?? 0) + (jumlah.DIBATALKAN ?? 0)],
                ]} />

                <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-5">
                    <div className="rounded-lg bg-white p-5 lg:col-span-3">
                        <div className="mb-3 flex items-center justify-between gap-4">
                            <h3 className="text-sm font-semibold text-slate-900">Menunggu tindakan</h3>
                            <Link href="/dashboard/pengajuan" prefetch={false} className="text-sm font-semibold text-brand-700 hover:underline">Lihat semua</Link>
                        </div>
                        {tindakan.length === 0 ? (
                            <p className="py-10 text-center text-sm text-slate-600">
                                Tidak ada yang menunggu. Laporan yang belum dikirim akan muncul di sini.
                            </p>
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {tindakan.map((p) => (
                                    <li key={p.id}>
                                        <Link href={`/dashboard/pengajuan/${p.id}`} prefetch={false} className="flex flex-col gap-2 rounded-md px-2 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4">
                                            <span className="min-w-0 flex-1">
                                                <span className="line-clamp-1 text-sm font-semibold text-slate-900">{p.uraianKegiatan}</span>
                                                <span className="text-xs text-slate-600">
                                                    {p.tujuan.map((t) => t.namaKota).join(", ")}, {p.tglMulai.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                                                </span>
                                            </span>
                                            <span><StatusBadge status={getDisplayStatus(p)} /></span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="flex flex-col rounded-lg bg-white p-5 lg:col-span-2">
                        <h3 className="text-sm font-semibold text-slate-900">Perjalanan per bulan, {tahun}</h3>
                        <ol className="mt-5 flex min-h-48 flex-1 items-end gap-1.5">
                            {perBulan.map((b) => {
                                const total = b.selesai + b.lainnya;
                                return (
                                    <li key={b.nama} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 text-xs text-slate-600">
                                        <span className="sr-only">{b.nama}: {b.selesai} selesai, {b.lainnya} berjalan</span>
                                        <span aria-hidden="true" className="font-semibold text-slate-900">{total || ""}</span>
                                        <span aria-hidden="true" className="flex w-full max-w-5 flex-col overflow-hidden rounded-sm" style={{ height: `${(total / puncak) * 75}%` }}>
                                            <span className="bg-slate-400" style={{ flex: b.lainnya }} />
                                            <span className="bg-brand-600" style={{ flex: b.selesai }} />
                                        </span>
                                        <span aria-hidden="true">{b.nama}</span>
                                    </li>
                                );
                            })}
                        </ol>
                        <div className="mt-4 flex gap-5 text-xs text-slate-700" aria-hidden="true">
                            <span className="flex items-center gap-2"><span className="h-2 w-4 rounded-sm bg-brand-600" /> Selesai</span>
                            <span className="flex items-center gap-2"><span className="h-2 w-4 rounded-sm bg-slate-400" /> Berjalan</span>
                        </div>
                    </div>
                </div>
            </section>

            <section aria-labelledby="judul-anggaran" className="flex min-w-0 flex-col gap-4">
                <Strip id="judul-anggaran" icon={Wallet} judul="Anggaran" metrik={[
                    ["Pagu", rupiah(totalPagu)],
                    ["Realisasi", rupiah(totalPakai)],
                    ["Sisa", rupiah(totalPagu - totalPakai)],
                ]} />

                <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-4">
                    <div className="rounded-lg bg-white p-5">
                        <h3 className="text-sm font-semibold text-slate-900">Serapan anggaran</h3>
                        <svg viewBox="0 0 200 112" className="mx-auto mt-6 w-full max-w-60" role="img" aria-label={`Serapan ${serapan.toFixed(1)} persen dari pagu`}>
                            <path d="M14 100a86 86 0 0 1 172 0" fill="none" strokeWidth="18" className="stroke-slate-200" />
                            <path d="M14 100a86 86 0 0 1 172 0" fill="none" strokeWidth="18" pathLength="100" strokeDasharray={`${Math.min(serapan, 100)} 100`} className="stroke-brand-600" />
                            <text x="100" y="98" textAnchor="middle" className="fill-slate-900 text-3xl font-bold">{serapan.toFixed(1)}%</text>
                        </svg>
                    </div>

                    <div className="rounded-lg bg-white p-5 lg:col-span-3">
                        <h3 className="mb-3 text-sm font-semibold text-slate-900">{isUpperAdmin ? "Realisasi per bidang" : "Realisasi per sub kegiatan"}</h3>
                        {baris.length === 0 ? (
                            <p className="py-10 text-center text-sm text-slate-600">Belum ada pagu tahun {tahun}. Pagu diisi oleh Superadmin di Master Data, Sub Kegiatan.</p>
                        ) : (
                            <TabelRealisasi kolom={isUpperAdmin ? "Bidang" : "Sub kegiatan"} baris={baris} />
                        )}
                    </div>
                </div>
            </section>
            </div>

            {isUpperAdmin && perSub.length > 0 && (
                <section aria-labelledby="judul-per-sub" className="rounded-lg bg-white p-5">
                    <h2 id="judul-per-sub" className="mb-3 text-sm font-semibold text-slate-900">Realisasi per sub kegiatan</h2>
                    <TabelRealisasi kolom="Sub kegiatan" baris={perSub} />
                </section>
            )}

            {ROLE_PENYETUJU.includes(session.role) && (
                <Suspense key={tahun} fallback={<KerangkaKeuangan />}>
                    <RingkasanKeuangan tahun={tahun} lingkup={isUpperAdmin ? { bidang: { perangkatDaerahId: session.perangkatDaerahId } } : lingkupSubKegiatan(session)} />
                </Suspense>
            )}
        </div>
    );
}

interface Baris { nama: string; kode: string; pagu: number; pakai: number }

function TabelRealisasi({ kolom, baris }: { kolom: string; baris: Baris[] }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-slate-100 text-xs text-slate-700">
                    <tr>
                        <th scope="col" className="rounded-l-sm px-3 py-2.5 font-semibold">{kolom}</th>
                        <th scope="col" className="px-3 py-2.5 font-semibold">Serapan</th>
                        <th scope="col" className="px-3 py-2.5 text-right font-semibold">Pagu</th>
                        <th scope="col" className="px-3 py-2.5 text-right font-semibold">Realisasi</th>
                        <th scope="col" className="rounded-r-sm px-3 py-2.5 text-right font-semibold">Sisa</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {baris.map((b) => {
                        const pct = persen(b.pakai, b.pagu);
                        return (
                            <tr key={b.nama + b.kode}>
                                <td className="px-3 py-3">
                                    <p className="font-semibold text-slate-900">{b.nama}</p>
                                    <p className="text-xs text-slate-600">{b.kode}</p>
                                </td>
                                <td className="px-3 py-3">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2 w-20 overflow-hidden rounded-sm bg-slate-200" aria-hidden="true">
                                            <span className="block h-full bg-brand-600" style={{ width: `${Math.min(pct, 100)}%` }} />
                                        </span>
                                        <span className="text-xs font-semibold text-slate-900">{pct.toFixed(1)}%</span>
                                    </div>
                                </td>
                                <td className="whitespace-nowrap px-3 py-3 text-right text-slate-700">{rupiah(b.pagu)}</td>
                                <td className="whitespace-nowrap px-3 py-3 text-right text-slate-700">{rupiah(b.pakai)}</td>
                                <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-slate-900">{rupiah(b.pagu - b.pakai)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
