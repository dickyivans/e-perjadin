import { prisma } from "@/lib/prisma";
import {
    FileSearch,
    MapPin,
    Calendar,
    MoreVertical,
    ArrowUpRight,
    Plus
} from 'lucide-react';
import Link from 'next/link';

export const dynamic = "force-dynamic";

export default async function DaftarPengajuanPage() {
    const pengajuan = await prisma.pengajuan.findMany({
        orderBy: {
            createdAt: 'desc'
        },
        include: {
            perangkatDaerah: true,
            pegawai: {
                include: {
                    pegawai: true
                }
            }
        }
    });

    return (
        <div className="space-y-6">
            {/* --- HEADER HALAMAN --- */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight font-sans">Daftar Pengajuan</h1>
                    <p className="text-slate-500">Kelola dan verifikasi seluruh permohonan perjalanan dinas.</p>
                </div>
                <div className="flex gap-3">
                    <button className="bg-white border border-slate-200 text-slate-700 px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2">
                        Export Excel
                    </button>
                    <button className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center gap-2">
                        <Plus className="w-4 h-4" /> Tambah Manual
                    </button>
                </div>
            </div>

            {/* --- TABEL CONTAINER --- */}
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-100">
                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">Detail Kegiatan</th>
                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">Personel</th>
                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">Tujuan & Waktu</th>
                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-center">Status</th>
                            <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Aksi</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                        {pengajuan.length > 0 ? (
                            pengajuan.map((item) => (
                                <tr key={item.id} className="group hover:bg-indigo-50/30 transition-all">
                                    <td className="px-8 py-6">
                                        <div className="flex flex-col">
                                            {/* Pastikan noSuratTugas benar-benar ada di database */}
                                            <span className="text-[10px] font-bold text-indigo-600 mb-1 uppercase tracking-wider">
                                                {item.noSuratTugas || 'TANPA NO. SURAT'}
                                            </span>
                                            <Link
                                                href={`/dashboard/pengajuan/${item.id}`}
                                                className="font-bold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-1"
                                            >
                                                {item.uraianKegiatan}
                                            </Link>
                                            <span className="text-xs text-slate-400 mt-1 font-medium">
                                                {item.perangkatDaerah.nama}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex -space-x-3 group-hover:space-x-1 transition-all">
                                            {item.pegawai.map((p, idx) => (
                                                <div
                                                    key={idx}
                                                    className="w-9 h-9 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-600 shadow-sm"
                                                    title={p.pegawai.nama}
                                                >
                                                    {p.pegawai.nama.split(' ').map(n => n[0]).join('')}
                                                </div>
                                            ))}
                                            {item.pegawai.length === 0 && <span className="text-xs text-slate-300 italic">Kosong</span>}
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex flex-col gap-1.5">
                                            <div className="flex items-center gap-2 text-sm font-bold text-slate-700 font-sans">
                                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                                {item.tujuan}
                                            </div>
                                            <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                                {new Date(item.tglMulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} - {new Date(item.tglSelesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 text-center">
                                            <span className={`
                                                inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider
                                                ${item.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                                                item.status === 'DISETUJUI' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}
                                            `}>
                                                {item.status}
                                            </span>
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <div className="flex justify-end items-center gap-2">
                                            <Link
                                                href={`/dashboard/pengajuan/${item.id}`}
                                                className="flex items-center gap-2 px-4 py-2 bg-slate-100 group-hover:bg-indigo-600 group-hover:text-white rounded-xl text-slate-500 text-[11px] font-bold transition-all shadow-sm group-hover:shadow-indigo-200"
                                            >
                                                Kelola <ArrowUpRight className="w-3.5 h-3.5" />
                                            </Link>
                                            </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={5} className="px-8 py-24 text-center">
                                    <div className="flex flex-col items-center opacity-30">
                                        <FileSearch className="w-16 h-16 mb-4" />
                                        <p className="font-bold text-lg">Belum Ada Pengajuan</p>
                                        <p className="text-sm">Silakan jalankan seed data atau tambahkan pengajuan baru.</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>

                {/* --- FOOTER / INFO --- */}
                <div className="px-8 py-5 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                    <span>Database: PostgreSQL (Docker)</span>
                    <span>Total: {pengajuan.length} Pengajuan</span>
                </div>
            </div>
        </div>
    );
}