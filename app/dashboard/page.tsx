import { prisma } from "@/lib/prisma";
import {
    FileText,
    CheckCircle2,
    Clock,
    TrendingUp,
    MapPin,
    Wallet,
    Calendar,
    ArrowUpRight,
    AlertCircle
} from 'lucide-react';

export default async function DashboardPage() {
    const hariIni = new Date();

    const allPengajuan = await prisma.pengajuan.findMany({
        select: {
            status: true,
            tglSelesai: true,
            urlLaporan: true
        }
    });

    const totalCount = allPengajuan.length;

    const counts = allPengajuan.reduce((acc, curr) => {
        const status = curr.status;
        // Logika Status Virtual PELAPORAN (Tetap sama untuk perhitungan)
        if (status === 'PERJALANAN_DINAS' && hariIni > new Date(curr.tglSelesai) && !curr.urlLaporan) {
            acc.PELAPORAN++;
        } else {
            acc[status] = (acc[status] || 0) + 1;
        }
        return acc;
    }, {
        PENGAJUAN: 0,
        PERJALANAN_DINAS: 0,
        PELAPORAN: 0,
        PENCAIRAN: 0,
        DITOLAK: 0
    });

    // Helper untuk mengubah nama status yang kaku menjadi bahasa yang lebih ramah
    const formatStatus = (status: string) => {
        const map: Record<string, string> = {
            'PENGAJUAN': 'Proses Pengajuan',
            'PERJALANAN_DINAS': 'Sedang Dinas',
            'PELAPORAN': 'Perlu Laporan',
            'PENCAIRAN': 'Selesai',
            'DITOLAK': 'Ditolak'
        };
        return map[status] || status;
    };

    const [totalBudget, avgDuration] = await Promise.all([
        prisma.penginapan.aggregate({ _sum: { totalHarga: true } }),
        prisma.pengajuan.aggregate({ _avg: { jumlahHari: true } }),
    ]);

    const stats = [
        { label: formatStatus('PENGAJUAN'), value: counts.PENGAJUAN, icon: FileText, color: 'bg-blue-50 text-blue-600', border: 'border-blue-100' },
        { label: formatStatus('PERJALANAN_DINAS'), value: counts.PERJALANAN_DINAS, icon: MapPin, color: 'bg-amber-50 text-amber-600', border: 'border-amber-100' },
        { label: formatStatus('PELAPORAN'), value: counts.PELAPORAN, icon: AlertCircle, color: 'bg-red-50 text-red-600', border: 'border-red-100' },
        { label: formatStatus('PENCAIRAN'), value: counts.PENCAIRAN, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600', border: 'border-emerald-100' },
    ];

    const getRate = (val: number) => totalCount > 0 ? (val / totalCount) * 100 : 0;

    return (
        <div className="space-y-10 pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Ringkasan Sistem</h1>
                    <p className="text-slate-500 font-medium">Monitoring perjalanan dinas berdasarkan flow terbaru.</p>
                </div>
                <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm">
                    <Calendar className="w-4 h-4 text-indigo-500" />
                    <span className="text-sm font-bold text-slate-700">Januari 2026</span>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, idx) => (
                    <div key={idx} className={`bg-white p-6 rounded-[2rem] border ${stat.border} shadow-sm relative overflow-hidden group hover:shadow-md transition-all`}>
                        <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center mb-4 group-hover:rotate-6 transition-transform`}>
                            <stat.icon className="w-6 h-6" />
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] mb-1">{stat.label}</p>
                        <p className="text-3xl font-black text-slate-900">{stat.value}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Chart Section */}
                <div className="bg-[#0f172a] p-8 rounded-[3rem] text-white shadow-xl">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-xl font-bold">Status Real-time</h2>
                            <p className="text-slate-400 text-xs mt-1">Distribusi berdasarkan fase perjalanan</p>
                        </div>
                        <TrendingUp className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div className="space-y-6">
                        {[
                            { label: formatStatus('PENCAIRAN'), val: counts.PENCAIRAN, color: 'bg-emerald-500' },
                            { label: formatStatus('PERJALANAN_DINAS'), val: counts.PERJALANAN_DINAS, color: 'bg-amber-500' },
                            { label: formatStatus('PELAPORAN'), val: counts.PELAPORAN, color: 'bg-red-500' },
                            { label: formatStatus('PENGAJUAN'), val: counts.PENGAJUAN, color: 'bg-blue-500' }
                        ].map((item, i) => (
                            <div key={i} className="space-y-2">
                                <div className="flex justify-between text-xs font-medium">
                                    <span className="text-slate-400">{item.label}</span>
                                    <span>{getRate(item.val).toFixed(1)}%</span>
                                </div>
                                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                                    <div className={`h-full ${item.color} rounded-full transition-all duration-1000`} style={{ width: `${getRate(item.val)}%` }}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Insight Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-between group hover:border-indigo-200 transition-colors">
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                            <Wallet className="w-6 h-6" />
                        </div>
                        <div className="mt-4">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Estimasi Realisasi Hotel</p>
                            <p className="text-2xl font-black text-slate-900 group-hover:text-indigo-600 transition-colors">Rp {totalBudget._sum.totalHarga?.toLocaleString('id-ID') || 0}</p>
                        </div>
                    </div>

                    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-between group hover:border-purple-200 transition-colors">
                        <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center">
                            <Clock className="w-6 h-6" />
                        </div>
                        <div className="mt-4">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Rata-rata Durasi Perjadin</p>
                            <p className="text-2xl font-black text-slate-900 group-hover:text-purple-600 transition-colors">{avgDuration._avg.jumlahHari?.toFixed(1) || 0} Hari</p>
                        </div>
                    </div>

                    <div className="bg-indigo-600 p-8 rounded-[2.5rem] sm:col-span-2 text-white relative overflow-hidden shadow-lg shadow-indigo-200">
                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                                <h3 className="font-bold text-lg">Analisis Sistem</h3>
                            </div>
                            <p className="text-indigo-100 text-sm leading-relaxed">Saat ini terdapat <strong>{counts.PELAPORAN} pengajuan</strong> yang telah melewati batas waktu dan memerlukan unggah Laporan Perjalanan Dinas segera.</p>
                        </div>
                        <ArrowUpRight className="absolute -top-4 -right-4 w-32 h-32 text-white opacity-5 rotate-12" />
                    </div>
                </div>
            </div>
        </div>
    );
}