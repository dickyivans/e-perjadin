import { prisma } from "@/lib/prisma";
import {
    ArrowLeft,
    CheckCircle2,
    XCircle,
    Printer,
    Car,
    Hotel,
    FileText,
    UserCheck,
    MapPin,
    CalendarDays
} from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const dynamic = "force-dynamic";

export default async function DetailPengajuanPage({ params }: { params: { id: string } }) {
    const { id } = await params;

    const data = await prisma.pengajuan.findUnique({
        where: { id: id },
        include: {
            perangkatDaerah: true,
            pegawai: {
                include: {
                    pegawai: true
                }
            },
            kendaraan: true,
            penginapan: true
        }
    });

    // Jika ID tidak ditemukan di database
    if (!data) notFound();

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* --- TOP BAR ACTIONS --- */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <Link href="/dashboard/pengajuan" className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 transition-all font-bold text-sm group">
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Kembali ke Daftar
                </Link>
                <div className="flex flex-wrap gap-3">
                    <button className="flex-1 md:flex-none bg-white border border-slate-200 text-slate-700 px-5 py-2.5 rounded-2xl font-bold text-xs hover:bg-slate-50 flex items-center justify-center gap-2 transition-all shadow-sm">
                        <Printer className="w-4 h-4" /> Cetak SPPD
                    </button>
                    <button className="flex-1 md:flex-none bg-red-50 text-red-600 px-5 py-2.5 rounded-2xl font-bold text-xs hover:bg-red-100 flex items-center justify-center gap-2 transition-all">
                        <XCircle className="w-4 h-4" /> Tolak
                    </button>
                    <button className="flex-1 md:flex-none bg-indigo-600 text-white px-6 py-2.5 rounded-2xl font-bold text-xs hover:bg-indigo-700 shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 transition-all">
                        <CheckCircle2 className="w-4 h-4" /> Setujui & Terbitkan
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* --- KOLOM KIRI: INFO UTAMA --- */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 md:p-10 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5">
                            <FileText className="w-32 h-32" />
                        </div>

                        <div className="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-[0.2em] mb-4">
                            <span className="w-8 h-[2px] bg-indigo-600"></span>
                            Detail Penugasan
                        </div>

                        <h2 className="text-3xl font-bold text-slate-900 mb-2 leading-tight">{data.uraianKegiatan}</h2>
                        <p className="text-slate-500 font-medium mb-8 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-slate-400" /> {data.perangkatDaerah.nama}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">No. Surat Tugas</p>
                                <p className="font-bold text-slate-700 break-all">{data.noSuratTugas}</p>
                            </div>
                            <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 flex flex-col justify-center">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Status Saat Ini</p>
                                <span className={`w-fit px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm ${
                                    data.status === 'PENDING' ? 'bg-amber-400 text-white' :
                                        data.status === 'DISETUJUI' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
                                }`}>
                                    {data.status}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* --- AKOMODASI & BIAYA --- */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm">
                        <div className="px-8 py-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                            <h3 className="font-bold text-slate-900 flex items-center gap-3 text-sm">
                                <Car className="w-5 h-5 text-indigo-500" /> Estimasi Biaya Perjalanan
                            </h3>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Diverifikasi Sistem</span>
                        </div>
                        <div className="p-8 space-y-4">
                            {/* Loop Kendaraan */}
                            {data.kendaraan.map((v, i) => (
                                <div key={v.id} className="flex items-center justify-between p-5 bg-white rounded-[1.5rem] border border-slate-100 hover:border-indigo-200 transition-colors shadow-sm">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                                            <Car className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-800">{v.namaTravel || 'Transportasi Umum'}</p>
                                            <p className="text-[11px] text-slate-500">{v.dari} → {v.tujuan} ({v.jenis})</p>
                                        </div>
                                    </div>
                                    <p className="font-bold text-slate-900 text-sm">
                                        Rp {Number(v.harga).toLocaleString('id-ID')}
                                    </p>
                                </div>
                            ))}

                            {/* Loop Penginapan */}
                            {data.penginapan.map((h, i) => (
                                <div key={h.id} className="flex items-center justify-between p-5 bg-white rounded-[1.5rem] border border-slate-100 hover:border-amber-200 transition-colors shadow-sm">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600">
                                            <Hotel className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-800">{h.namaHotel}</p>
                                            <p className="text-[11px] text-slate-500">{h.jumlahMalam} Malam di {h.kota}</p>
                                        </div>
                                    </div>
                                    <p className="font-bold text-slate-900 text-sm">
                                        Rp {Number(h.totalHarga).toLocaleString('id-ID')}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* --- KOLOM KANAN: PEGAWAI & LOG --- */}
                <div className="space-y-6">
                    <div className="bg-[#0f172a] text-white rounded-[2.5rem] p-8 shadow-xl">
                        <h3 className="font-bold mb-6 flex items-center gap-3 text-indigo-400 text-sm">
                            <UserCheck className="w-5 h-5" /> Personel Terlibat
                        </h3>
                        <div className="space-y-3">
                            {data.pegawai.map((p, i) => (
                                <div key={p.pegawaiNip} className="p-5 bg-slate-800/40 rounded-3xl border border-slate-700/50 flex items-start gap-4">
                                    <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-xs shrink-0">
                                        {p.pegawai.nama.charAt(0)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-bold text-xs truncate">{p.pegawai.nama}</p>
                                        <p className="text-[10px] text-slate-400 mt-0.5 tracking-wider">{p.pegawai.nip}</p>
                                        <div className="mt-2 text-[9px] bg-slate-700 text-indigo-300 inline-block px-2.5 py-1 rounded-lg font-bold uppercase tracking-widest">
                                            {p.pegawai.jabatan}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm">
                        <h3 className="font-bold text-slate-900 mb-6 text-sm flex items-center gap-2">
                            Jadwal Perjalanan
                        </h3>
                        <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <CalendarDays className="w-8 h-8 text-indigo-500 opacity-40" />
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Durasi</p>
                                <p className="font-bold text-slate-800 text-xs">{data.jumlahHari} Hari Perjalanan</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}