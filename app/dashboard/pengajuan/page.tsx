import { prisma } from "@/lib/prisma";
import {
    MapPin,
    ArrowUpRight,
    Plus,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import { getDisplayStatus } from "@/lib/utils";
import FilterSection from "./FilterSection";
import { Prisma, StatusPengajuan } from "@prisma/client";
import { getSession } from "@/lib/auth";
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

    const currentPage = Number(params.page) || 1;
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
        andConditions.push({ status: params.status as StatusPengajuan });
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

    const formatStatusLabel = (status: string) => {
        const labels: Record<string, string> = {
            'PENGAJUAN': 'Pengajuan Baru',
            'PERJALANAN_DINAS': 'Sedang Dinas',
            'PELAPORAN': 'Perlu Laporan',
            'PENCAIRAN': 'Selesai',
            'DITOLAK': 'Ditolak'
        };
        return labels[status] || status.replace('_', ' ');
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Daftar Perjalanan Dinas</h1>
                    <p className="text-slate-500 font-medium italic">
                        {session.role === 'USER' && "Menampilkan perjalanan dinas pribadi."}
                        {session.role === 'ADMIN_BIDANG' && "Menampilkan data bidang & perjalanan pribadi Anda."}
                        {session.role === 'ADMIN_DINAS' && "Menampilkan data perjalanan satu dinas."}
                    </p>
                </div>
                <div className="flex gap-3">
                    <Link href="/dashboard/pengajuan/baru" className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center gap-2">
                        <Plus className="w-4 h-4" /> Buat Perjalanan Dinas
                    </Link>
                </div>
            </div>

            <FilterSection />

            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-400">
                            <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest">Detail Perjalanan</th>
                            <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-center">Personel</th>
                            <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest">Tujuan</th>
                            <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-center min-w-[150px]">Status</th>
                            <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-right">Aksi</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                        {pengajuan.length > 0 ? (
                            pengajuan.map((item) => {
                                const displayStatus = getDisplayStatus(item);
                                const listTujuan = item.tujuan || [];

                                return (
                                    <tr key={item.id} className="group hover:bg-slate-50/80 transition-all">
                                        <td className="px-8 py-6">
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-black text-indigo-500 mb-1 tracking-wider uppercase">
                                                    {item.noSuratTugas}
                                                </span>
                                                <span className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                                                    {item.uraianKegiatan}
                                                </span>
                                                <span className="text-[11px] text-slate-400 mt-1 font-medium italic">
                                                    {item.perangkatDaerah?.nama}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex justify-center -space-x-3">
                                                {item.pegawai.map((p, idx) => (
                                                    <div key={idx} className="w-9 h-9 rounded-full bg-white border-2 border-slate-100 flex items-center justify-center text-[10px] font-black text-slate-600 shadow-sm ring-2 ring-white" title={p.pegawai.nama}>
                                                        {p.pegawai.nama.charAt(0)}
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-sm font-bold text-slate-700">
                                            <div className="flex items-start gap-2">
                                                <MapPin className="w-3.5 h-3.5 text-slate-300 mt-0.5 flex-shrink-0" />
                                                <div className="flex flex-col gap-1">
                                                    <span className="whitespace-nowrap">
                                                        {listTujuan.length > 0 ? listTujuan[0].namaKota : '-'}
                                                    </span>
                                                    {listTujuan.length > 1 && (
                                                        <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded w-fit font-black uppercase">
                                                            +{listTujuan.length - 1} Lokasi Lainnya
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="text-[10px] text-slate-400 font-medium mt-1 ml-5">
                                                {item.tglMulai ? new Date(item.tglMulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            <span className={`
                                                px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest whitespace-nowrap inline-block border
                                                ${displayStatus === 'PENGAJUAN' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                                                displayStatus === 'PERJALANAN_DINAS' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                    displayStatus === 'PELAPORAN' ? 'bg-red-50 text-red-600 border-red-100 animate-pulse' :
                                                        displayStatus === 'PENCAIRAN' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-600 border-slate-100'}
                                            `}>
                                                {formatStatusLabel(displayStatus)}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <Link href={`/dashboard/pengajuan/${item.id}`} className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-[11px] font-bold hover:bg-indigo-600 transition-all">
                                                Detail <ArrowUpRight className="w-3.5 h-3.5" />
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={5} className="px-8 py-20 text-center text-slate-400 italic font-medium">Data tidak ditemukan.</td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="px-8 py-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                        Menampilkan {pengajuan.length} dari {totalCount} Data
                    </p>
                    <div className="flex gap-2">
                        <Link
                            href={getPaginationUrl(currentPage - 1)}
                            className={`p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-all ${currentPage <= 1 ? 'pointer-events-none opacity-50' : ''}`}
                        >
                            <ChevronLeft className="w-4 h-4 text-slate-600" />
                        </Link>
                        {[...Array(totalPages)].map((_, i) => (
                            <Link
                                key={i}
                                href={getPaginationUrl(i + 1)}
                                className={`w-8 h-8 flex items-center justify-center rounded-lg text-[11px] font-bold transition-all ${currentPage === i + 1 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                            >
                                {i + 1}
                            </Link>
                        ))}
                        <Link
                            href={getPaginationUrl(currentPage + 1)}
                            className={`p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-all ${currentPage >= totalPages ? 'pointer-events-none opacity-50' : ''}`}
                        >
                            <ChevronRight className="w-4 h-4 text-slate-600" />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}