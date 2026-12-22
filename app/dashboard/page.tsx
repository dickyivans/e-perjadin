// app/dashboard/page.tsx
import { prisma } from "@/lib/prisma";
import {
    FileText,
    CheckCircle2,
    TrendingUp,
    MapPin,
    Wallet,
    Calendar,
    ArrowUpRight,
    AlertCircle,
    Building2,
    PieChart,
    Users,
    ChevronRight
} from 'lucide-react';
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";

// Define interfaces to replace 'any'
interface SubKegiatanData {
    nama: string;
    kodeKegiatan: string;
    paguAnggaran: Prisma.Decimal | number;
    paguTerpakai: Prisma.Decimal | number;
}

interface BidangWithSubKegiatan {
    id: number;
    nama: string;
    subKegiatan: {
        paguAnggaran: Prisma.Decimal | number;
        paguTerpakai: Prisma.Decimal | number;
    }[];
}

export default async function DashboardPage() {
    const session = await getSession();
    if (!session) redirect("/login?expired=1");

    const hariIni = new Date();
    const isUpperAdmin = session.role === "ADMIN_DINAS" || session.role === "SUPERADMIN";
    const isAdminBidang = session.role === "ADMIN_BIDANG";

    let namaBidang = "";
    if (isAdminBidang && session.bidangId) {
        const bidang = await prisma.bidang.findUnique({
            where: { id: session.bidangId },
            select: { nama: true }
        });
        namaBidang = bidang?.nama || "";
    }

    // 1. QUERY DATA PENGAJUAN (Type-safe mapping)
    const wherePengajuan: Prisma.PengajuanWhereInput = {};
    if (isAdminBidang && session.bidangId) {
        wherePengajuan.subKegiatan = { bidangId: session.bidangId };
    } else if (isUpperAdmin) {
        wherePengajuan.perangkatDaerahId = session.perangkatDaerahId;
    } else {
        wherePengajuan.pegawai = { some: { pegawaiNip: session.nip } };
    }

    const allPengajuan = await prisma.pengajuan.findMany({
        where: wherePengajuan,
        select: { status: true, tglSelesai: true, urlLaporan: true }
    });

    // 2. QUERY DATA ANGGARAN & STRUKTUR
    let totalPagu = 0;
    let totalRealisasi = 0;

    // Union type for the two possible data structures
    let financialData: (BidangWithSubKegiatan | SubKegiatanData)[] = [];

    if (isUpperAdmin) {
        const data = await prisma.bidang.findMany({
            where: { perangkatDaerahId: session.perangkatDaerahId },
            include: {
                subKegiatan: {
                    select: { paguAnggaran: true, paguTerpakai: true }
                }
            }
        });
        financialData = data as BidangWithSubKegiatan[];

        data.forEach(b => {
            b.subKegiatan.forEach((sk) => {
                totalPagu += Number(sk.paguAnggaran);
                totalRealisasi += Number(sk.paguTerpakai);
            });
        });
    } else {
        const data = await prisma.subKegiatan.findMany({
            where: { bidangId: session.bidangId || 0 },
            select: {
                nama: true,
                kodeKegiatan: true,
                paguAnggaran: true,
                paguTerpakai: true
            }
        });
        financialData = data as SubKegiatanData[];

        data.forEach(sk => {
            totalPagu += Number(sk.paguAnggaran);
            totalRealisasi += Number(sk.paguTerpakai);
        });
    }

    const sisaPagu = totalPagu - totalRealisasi;

    // Logic Counter Status
    const counts = allPengajuan.reduce((acc, curr) => {
        if (curr.status === 'PERJALANAN_DINAS' && hariIni > new Date(curr.tglSelesai) && !curr.urlLaporan) {
            acc.PELAPORAN++;
        } else {
            const key = curr.status as keyof typeof acc;
            if (key in acc) {
                acc[key]++;
            }
        }
        return acc;
    }, { PENGAJUAN: 0, PERJALANAN_DINAS: 0, PELAPORAN: 0, PENCAIRAN: 0, DITOLAK: 0 });

    const stats = [
        { label: 'Pengajuan', value: counts.PENGAJUAN, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
        { label: 'Sedang Dinas', value: counts.PERJALANAN_DINAS, icon: MapPin, color: 'text-amber-600', bg: 'bg-amber-50' },
        { label: 'Perlu Laporan', value: counts.PELAPORAN, icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50' },
        { label: 'Selesai', value: counts.PENCAIRAN, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    ];

    return (
        <div className="space-y-8 pb-10">
            {/* Header */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                        {isUpperAdmin ? "Panel Kendali Dinas" : `Dashboard ${namaBidang}`}
                    </h1>
                    <p className="text-slate-500 font-medium">
                        {isUpperAdmin
                            ? "Ringkasan performa anggaran seluruh bidang."
                            : "Detail pagu dan realisasi sub-kegiatan bidang Anda."}
                    </p>
                </div>
                <div className="hidden md:flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm text-sm font-bold text-slate-700">
                    <Calendar className="w-4 h-4 text-indigo-500" />
                    Februari 2026
                </div>
            </div>

            {/* Financial Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'TOTAL PAGU BIDANG', val: totalPagu, icon: Wallet, color: 'text-indigo-600', bg: 'bg-indigo-50' },
                    { label: 'TOTAL REALISASI', val: totalRealisasi, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                    { label: 'SISA ANGGARAN', val: sisaPagu, icon: PieChart, color: 'text-slate-600', bg: 'bg-slate-50' },
                ].map((item, i) => (
                    <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-5">
                        <div className={`w-14 h-14 ${item.bg} ${item.color} rounded-2xl flex items-center justify-center`}>
                            <item.icon className="w-7 h-7" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.label}</p>
                            <p className="text-xl font-black text-slate-900">Rp {item.val.toLocaleString('id-ID')}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Kolom Kiri: Progress Serapan */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-[#0f172a] p-8 rounded-[2.5rem] text-white shadow-xl">
                        <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                            <Building2 className="w-5 h-5 text-indigo-400" />
                            Persentase Serapan
                        </h3>
                        <div className="space-y-6">
                            {financialData.slice(0, 4).map((item, i) => {
                                let itemPagu = 0;
                                let itemPakai = 0;
                                let namaItem = "";

                                if ('subKegiatan' in item) {
                                    // It's BidangWithSubKegiatan (Admin Dinas view)
                                    itemPagu = item.subKegiatan.reduce((a, b) => a + Number(b.paguAnggaran), 0);
                                    itemPakai = item.subKegiatan.reduce((a, b) => a + Number(b.paguTerpakai), 0);
                                    namaItem = item.nama;
                                } else {
                                    // It's SubKegiatanData (Admin Bidang view)
                                    itemPagu = Number(item.paguAnggaran);
                                    itemPakai = Number(item.paguTerpakai);
                                    namaItem = item.nama;
                                }

                                const pct = itemPagu > 0 ? (itemPakai / itemPagu) * 100 : 0;

                                return (
                                    <div key={i} className="space-y-2">
                                        <div className="flex justify-between text-[11px] font-bold uppercase tracking-tight">
                                            <span className="text-slate-400 truncate w-40">{namaItem}</span>
                                            <span className="text-indigo-400">{pct.toFixed(1)}%</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pct}%` }}></div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Quick Insight Card */}
                    <div className="bg-indigo-600 p-8 rounded-[2.5rem] text-white relative overflow-hidden">
                        <div className="relative z-10">
                            <h3 className="font-bold text-lg mb-2">Informasi</h3>
                            <p className="text-indigo-100 text-xs leading-relaxed">
                                {isAdminBidang
                                    ? `Bidang Anda memiliki ${financialData.length} Sub Kegiatan aktif. Pastikan semua SPJ telah diinput ke sistem.`
                                    : "Gunakan menu laporan untuk mendownload rekapitulasi per bidang secara kolektif."
                                }
                            </p>
                        </div>
                        <ArrowUpRight className="absolute -top-6 -right-6 w-24 h-24 text-white opacity-10" />
                    </div>
                </div>

                {/* Kolom Kanan: Stats Utama & Tabel Detail Sub Kegiatan */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Status Counters */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {stats.map((stat, idx) => (
                            <div key={idx} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                                <div className={`w-10 h-10 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center mb-3`}>
                                    <stat.icon className="w-5 h-5" />
                                </div>
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{stat.label}</p>
                                <p className="text-2xl font-black text-slate-900">{stat.value}</p>
                            </div>
                        ))}
                    </div>

                    {/* TABEL DETAIL PAGU (Hanya untuk Admin Bidang) */}
                    {isAdminBidang && (
                        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                            <div className="p-6 border-b border-slate-50 flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-indigo-500" />
                                    Rincian Pagu Sub Kegiatan
                                </h3>
                                <span className="text-[10px] bg-slate-100 px-3 py-1 rounded-full font-bold text-slate-500 uppercase">
                                    {financialData.length} Kegiatan
                                </span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                    <tr className="bg-slate-50/50">
                                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Sub Kegiatan</th>
                                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Pagu</th>
                                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Realisasi</th>
                                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Sisa</th>
                                    </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                    {(financialData as SubKegiatanData[]).map((sub, i) => {
                                        const sisa = Number(sub.paguAnggaran) - Number(sub.paguTerpakai);
                                        return (
                                            <tr key={i} className="hover:bg-slate-50/50 transition-colors group">
                                                <td className="px-6 py-4">
                                                    <p className="text-sm font-bold text-slate-700 group-hover:text-indigo-600 transition-colors">{sub.nama}</p>
                                                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">{sub.kodeKegiatan}</p>
                                                </td>
                                                <td className="px-6 py-4 text-right text-sm font-medium text-slate-600">
                                                    {Number(sub.paguAnggaran).toLocaleString('id-ID')}
                                                </td>
                                                <td className="px-6 py-4 text-right text-sm font-bold text-emerald-600">
                                                    {Number(sub.paguTerpakai).toLocaleString('id-ID')}
                                                </td>
                                                <td className="px-6 py-4 text-right text-sm font-bold text-slate-900">
                                                    {sisa.toLocaleString('id-ID')}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Jika Admin Dinas, tampilkan Ringkasan Bidang saja */}
                    {isUpperAdmin && (
                        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-5">
                                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center">
                                    <Users className="w-6 h-6" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-800">Monitoring SDM Dinas</h4>
                                    <p className="text-xs text-slate-500">Lihat seluruh aktivitas pegawai di semua bidang.</p>
                                </div>
                            </div>
                            <button className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:gap-3 transition-all">
                                Buka Rekapitulasi <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}