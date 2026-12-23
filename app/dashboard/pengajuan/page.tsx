import { prisma } from "@/lib/prisma";
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { getDisplayStatus, whereDisplayStatus } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import FilterSection from "./FilterSection";
import { Prisma } from "@prisma/client";
import { getSession, ROLE_PENYETUJU } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type PengajuanWithRelations = Prisma.PengajuanGetPayload<{
    include: {
        perangkatDaerah: { select: { nama: true } },
        tujuan: true,
        pegawai: {
            orderBy: { urutan: 'asc' },
            include: {
                pegawai: { select: { nama: true, nip: true } }
            }
        }
    }
}>;

interface PageProps {
    searchParams: Promise<{
        page?: string;
        status?: string;
        q?: string;
        from?: string;
        to?: string;
    }>;
}

export default async function DaftarPengajuanPage({ searchParams }: PageProps) {
    const params = await searchParams;
    const session = await getSession();

    if (!session) redirect("/login?expired=1");

    const currentPage = Math.max(1, Number(params.page) || 1);
    const pageSize = 8;
    const skip = (currentPage - 1) * pageSize;

    const where: Prisma.PengajuanWhereInput = {};
    const andConditions: Prisma.PengajuanWhereInput[] = [];

    // LOGIC FILTER BERDASARKAN ROLE
    if (session.role === "USER") {
        andConditions.push({ pegawai: { some: { pegawaiNip: session.nip } } });
    } else if (session.role === "ADMIN_BIDANG") {
        // PERUBAHAN DI SINI:
        // Tampilkan jika milik bidangnya ATAU jika NIP admin tersebut ada di daftar pegawai pengajuan
        andConditions.push({
            OR: [
                { subKegiatan: { bidangId: session.bidangId || 0 } },
                { pegawai: { some: { pegawaiNip: session.nip } } }
            ]
        });
    } else if (session.role === "ADMIN_DINAS") {
        andConditions.push({ perangkatDaerahId: session.perangkatDaerahId });
    }

    // Filter Status
    if (params.status && params.status !== "ALL") {
        andConditions.push(whereDisplayStatus(params.status));
    }

    // Filter Pencarian
    if (params.q) {
        andConditions.push({
            OR: [
                { uraianKegiatan: { contains: params.q, mode: 'insensitive' } },
                { noSuratTugas: { contains: params.q, mode: 'insensitive' } },
                { tujuan: { some: { namaKota: { contains: params.q, mode: 'insensitive' } } } },
            ]
        });
    }

    // Filter Tanggal
    if (params.from || params.to) {
        andConditions.push({
            tglMulai: {
                ...(params.from && { gte: new Date(params.from) }),
                ...(params.to && { lte: new Date(params.to) }),
            }
        });
    }

    if (andConditions.length > 0) where.AND = andConditions;

    const [pengajuan, totalCount] = await Promise.all([
        (prisma.pengajuan.findMany({
            where,
            take: pageSize,
            skip: skip,
            orderBy: { createdAt: 'desc' },
            omit: { laporan: true },
            include: {
                perangkatDaerah: { select: { nama: true } },
                tujuan: true,
                pegawai: {
                    orderBy: { urutan: 'asc' },
                    include: {
                        pegawai: { select: { nama: true, nip: true } }
                    }
                }
            }
        }) as unknown) as Promise<PengajuanWithRelations[]>,
        prisma.pengajuan.count({ where })
    ]);

    const totalPages = Math.ceil(totalCount / pageSize);

    const getPaginationUrl = (pageNumber: number) => {
        const p = new URLSearchParams();
        if (params.status) p.set('status', params.status);
        if (params.q) p.set('q', params.q);
        if (params.from) p.set('from', params.from);
        if (params.to) p.set('to', params.to);
        p.set('page', pageNumber.toString());
        return `?${p.toString()}`;
    };

    const adaFilter = Boolean(params.q || params.status || params.from || params.to);
    const tanggal = (d: Date) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    const halaman = [...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages])]
        .filter((n) => n >= 1 && n <= totalPages);
    const tombolHalaman = "flex size-11 items-center justify-center rounded-md text-sm font-semibold";

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Perjalanan Dinas</h1>
                    <p className="text-sm text-slate-600">
                        {session.role === 'USER' && "Perjalanan dinas yang Anda ikuti."}
                        {session.role === 'ADMIN_BIDANG' && "Perjalanan dinas bidang Anda dan yang Anda ikuti."}
                        {session.role === 'ADMIN_DINAS' && "Seluruh perjalanan dinas di dinas Anda."}
                    </p>
                </div>
                {ROLE_PENYETUJU.includes(session.role) && (
                    <Link href="/dashboard/pengajuan/baru" prefetch={false} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700">
                        <Plus className="size-4" aria-hidden="true" /> Buat perjalanan dinas
                    </Link>
                )}
            </div>

            <FilterSection key={[params.q, params.status, params.from, params.to].join("|")} />

            <div className="overflow-hidden rounded-lg bg-white">
                {pengajuan.length === 0 ? (
                    <div className="px-6 py-16 text-center text-sm text-slate-600">
                        <p className="font-semibold text-slate-900">{adaFilter ? "Tidak ada yang cocok dengan filter" : "Belum ada perjalanan dinas"}</p>
                        <p className="mt-1">{adaFilter ? "Ubah kata kunci, status, atau tanggal." : "Mulai dengan membuat perjalanan dinas baru."}</p>
                    </div>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-100 text-xs text-slate-700">
                            <tr>
                                <th scope="col" className="px-5 py-3 font-semibold">Kegiatan</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold lg:table-cell">Pelaksana</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">Tujuan</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">Berangkat</th>
                                <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {pengajuan.map((item) => {
                                const tujuan = item.tujuan.map((t) => t.namaKota).join(", ") || "-";
                                const [pertama, ...lain] = item.pegawai;
                                return (
                                    <tr key={item.id} className="relative transition-colors hover:bg-slate-50">
                                        <td className="px-5 py-4">
                                            {/* after:inset-0 membuat seluruh baris bisa diklik */}
                                            <Link href={`/dashboard/pengajuan/${item.id}`} prefetch={false} className="line-clamp-2 font-semibold text-slate-900 after:absolute after:inset-0 hover:text-brand-700">
                                                {item.uraianKegiatan}
                                            </Link>
                                            <p className="mt-1 text-xs text-slate-600">{item.noSuratTugas || "Nomor surat belum ada"}</p>
                                            <p className="mt-1 text-xs text-slate-600 md:hidden">{tujuan}, {tanggal(item.tglMulai)}</p>
                                        </td>
                                        <td className="hidden px-5 py-4 text-slate-700 lg:table-cell">
                                            {pertama?.pegawai.nama ?? "-"}
                                            {lain.length > 0 && <span className="block text-xs text-slate-600">dan {lain.length} lainnya</span>}
                                        </td>
                                        <td className="hidden px-5 py-4 text-slate-700 md:table-cell">{tujuan}</td>
                                        <td className="hidden whitespace-nowrap px-5 py-4 text-slate-700 md:table-cell">{tanggal(item.tglMulai)}</td>
                                        <td className="px-5 py-4"><StatusBadge status={getDisplayStatus(item)} /></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}

                {totalCount > 0 && (
                    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 sm:flex-row">
                        <p className="text-sm text-slate-600">{pengajuan.length} dari {totalCount} data</p>
                        {totalPages > 1 && (
                            <nav aria-label="Halaman" className="flex items-center gap-1">
                                {currentPage > 1 && (
                                    <Link href={getPaginationUrl(currentPage - 1)} prefetch={false} aria-label="Halaman sebelumnya" className={`${tombolHalaman} text-slate-700 hover:bg-slate-100`}><ChevronLeft className="size-4" /></Link>
                                )}
                                {halaman.map((n) => (
                                    <Link key={n} href={getPaginationUrl(n)} prefetch={false} aria-current={n === currentPage ? "page" : undefined} className={`${tombolHalaman} ${n === currentPage ? "bg-brand-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}>{n}</Link>
                                ))}
                                {currentPage < totalPages && (
                                    <Link href={getPaginationUrl(currentPage + 1)} prefetch={false} aria-label="Halaman berikutnya" className={`${tombolHalaman} text-slate-700 hover:bg-slate-100`}><ChevronRight className="size-4" /></Link>
                                )}
                            </nav>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
