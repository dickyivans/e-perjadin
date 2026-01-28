import { prisma } from "@/lib/prisma";
import { FileText, Users, MapPin, Calendar } from 'lucide-react';

export default async function DashboardPage() {
    const totalPengajuan = await prisma.pengajuan.count();
    const pengajuanTerbaru = await prisma.pengajuan.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
            perangkatDaerah: true,
            pegawai: {
                include: { pegawai: true }
            }
        }
    });

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-slate-900 font-sans">Ringkasan Sistem</h1>
                <p className="text-slate-500">Data real-time dari database PostgreSQL.</p>
            </div>

            {/* Stats Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-4">
                        <FileText className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-slate-500">Total Pengajuan</p>
                    <p className="text-3xl font-bold text-slate-900">{totalPengajuan}</p>
                </div>
            </div>

            {/* Tabel Pengajuan */}
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                        <th className="px-8 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">ID / Kegiatan</th>
                        <th className="px-8 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">Pegawai</th>
                        <th className="px-8 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">Tujuan</th>
                    </tr>
                    </thead>
                    <tbody>
                    {pengajuanTerbaru.map((item) => (
                        <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                            <td className="px-8 py-6">
                                <p className="text-[10px] font-mono text-indigo-500 font-bold uppercase mb-1">#{item.id.slice(-6)}</p>
                                <p className="font-bold text-slate-900">{item.uraianKegiatan}</p>
                                <p className="text-xs text-slate-400 mt-1">{item.perangkatDaerah.nama}</p>
                            </td>
                            <td className="px-8 py-6">
                                <div className="flex -space-x-2">
                                    {item.pegawai.map((p, idx) => (
                                        <div key={idx} className="w-8 h-8 rounded-full bg-indigo-600 border-2 border-white flex items-center justify-center text-[10px] text-white font-bold" title={p.pegawai.nama}>
                                            {p.pegawai.nama.charAt(0)}
                                        </div>
                                    ))}
                                </div>
                            </td>
                            <td className="px-8 py-6 text-sm font-bold text-slate-700">
                                {item.tujuan}
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
                {pengajuanTerbaru.length === 0 && (
                    <div className="p-20 text-center text-slate-400 italic">Belum ada data pengajuan di database.</div>
                )}
            </div>
        </div>
    );
}