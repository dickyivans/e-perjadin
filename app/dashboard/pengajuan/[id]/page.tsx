import { prisma } from "@/lib/prisma";
import {
    ArrowLeft,
    Pencil,
    Car,
    FileText,
    UserCheck,
    CalendarDays,
    AlertCircle,
    UploadCloud,
    Briefcase,
    ExternalLink,
    Hotel,
    Ticket,
    Layers,
    Tag,
    MapPin,
    PlusCircle,
    Receipt,
} from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getDisplayStatus, STATUS_BISA_EDIT, type PengajuanStatusInput } from "@/lib/utils";
import { ApprovalButtons } from "@/app/dashboard/pengajuan/[id]/ApprovalButtons";
import { ReportingButtons } from "@/app/dashboard/pengajuan/[id]/ReportingButtons";
import type { PengajuanDetailData } from "@/app/dashboard/pengajuan/[id]/types";
import { UploadKuitansiButton } from "@/app/dashboard/pengajuan/[id]/UploadKuitansiButton";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface PageProps {
    params: Promise<{ id: string }>;
}

export default async function DetailPengajuanPage({ params }: PageProps) {
    const { id } = await params;
    const session = await getSession();

    if (!session) {
        redirect("/login?expired=1");
    }

    const userRole = session.role?.toUpperCase();
    const canApprove = ['SUPERADMIN', 'ADMIN_DINAS', 'ADMIN_BIDANG'].includes(userRole);

    const rawData = await prisma.pengajuan.findUnique({
        where: { id: id },
        include: {
            perangkatDaerah: true,
            tujuan: true,
            subKegiatan: {
                include: {
                    bidang: true
                }
            },
            pegawai: {
                include: {
                    pegawai: true
                }
            },
            kendaraan: {
                include: {
                    pegawai: true
                }
            },
            penginapan: {
                include: {
                    pegawai: true
                }
            },
            biayaPegawai: {
                include: {
                    pegawai: true
                }
            },
            pptk: true,
        }
    });

    if (!rawData) notFound();
    rawData.pegawai.sort((a, b) => a.urutan - b.urutan); // urutan sesuai pilihan di form

    /** * PERBAIKAN ISSUE DECIMAL:
     * Mengonversi objek Prisma (termasuk Decimal) menjadi Plain Object
     * agar bisa dilewatkan ke Client Component (ReportingButtons).
     */
    const data = JSON.parse(JSON.stringify(rawData)) as PengajuanDetailData;

    const displayStatus = getDisplayStatus(data as PengajuanStatusInput);

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'PENGAJUAN': return 'bg-amber-100 text-amber-700 border-amber-200';
            case 'DISETUJUI': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'PELAPORAN': return 'bg-indigo-100 text-indigo-700 border-indigo-200';
            case 'PENCAIRAN': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
            case 'DITOLAK': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-10 px-4 md:px-0">
            {/* --- TOP BAR --- */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <Link href="/dashboard/pengajuan" className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-bold text-sm transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar
                </Link>

                <div className="flex flex-wrap gap-3">
                    {STATUS_BISA_EDIT.includes(data.status) && (
                        <Link
                            href={`/dashboard/pengajuan/${data.id}/edit`}
                            className="flex items-center gap-2 bg-white border border-slate-200 hover:border-indigo-600 hover:text-indigo-600 text-slate-600 px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm"
                        >
                            <Pencil className="w-4 h-4" /> Edit
                        </Link>
                    )}

                    {displayStatus === 'PENGAJUAN' && (
                        <>
                            <Link
                                href={`/dashboard/pengajuan/${data.id}/create-sppd`}
                                className="flex items-center gap-2 bg-white border border-slate-200 hover:border-indigo-600 hover:text-indigo-600 text-slate-600 px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm"
                            >
                                <PlusCircle className="w-4 h-4" /> Buat Dokumen SPPD
                            </Link>
                            <ApprovalButtons id={data.id} canApprove={canApprove} />
                        </>
                    )}

                    {displayStatus === 'PELAPORAN' && (
                        <ReportingButtons
                            id={data.id}
                            pegawai={data.pegawai.map((p) => p.pegawai)}
                            data={data}
                        />
                    )}

                    {displayStatus === 'PENCAIRAN' && (
                        <Link
                            href={`/dashboard/pengajuan/${data.id}/create-kuitansi`}
                            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm shadow-emerald-200"
                        >
                            <Receipt className="w-4 h-4" /> Buat Kuitansi
                        </Link>
                    )}

                    {displayStatus === 'PENCAIRAN' && (
                        <ReportingButtons
                            id={data.id}
                            pegawai={data.pegawai.map((p) => p.pegawai)}
                            data={data}
                            mode="edit"
                        />
                    )}
                </div>
            </div>

            {/* --- ALERT PELAPORAN --- */}
            {displayStatus === 'PELAPORAN' && (
                <div className="bg-amber-50 border border-amber-100 rounded-[2rem] p-6 flex items-center gap-4 text-amber-700 shadow-sm shadow-amber-100/50">
                    <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center shrink-0">
                        <AlertCircle className="w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                        <p className="font-black text-[10px] uppercase tracking-[0.2em]">Tahap Pelaporan</p>
                        <p className="text-sm font-semibold opacity-90 leading-tight mt-0.5">Kegiatan telah selesai. Harap segera melengkapi rincian biaya riil dan dokumen pendukung.</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">

                    {/* --- INFO UTAMA --- */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-8 right-8 flex items-center gap-2">
                            <div className={`px-4 py-1.5 rounded-full border font-black text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-sm ${getStatusStyles(displayStatus)}`}>
                                <div className={`w-1.5 h-1.5 rounded-full animate-pulse bg-current`}></div>
                                {displayStatus}
                            </div>
                        </div>

                        <div className="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest mb-4">
                            <span className="w-8 h-[2px] bg-indigo-600"></span> Detail Penugasan
                        </div>
                        <h2 className="text-3xl font-bold text-slate-900 mb-2 leading-tight group-hover:text-indigo-900 transition-colors pr-32">
                            {data.uraianKegiatan}
                        </h2>
                        <p className="text-slate-500 font-medium mb-8 flex items-center gap-2 text-sm">
                            <Briefcase className="w-4 h-4 text-slate-400" /> {data.perangkatDaerah.nama}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-6 bg-indigo-50/30 rounded-[2rem] border border-indigo-100/50">
                                <div className="flex items-center gap-2 mb-1">
                                    <Layers className="w-3 h-3 text-indigo-400" />
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Bidang / Unit</p>
                                </div>
                                <p className="font-bold text-indigo-900 text-sm">
                                    {data.subKegiatan?.bidang?.nama || 'Tidak Diketahui'}
                                </p>
                            </div>
                            <div className="p-6 bg-indigo-50/30 rounded-[2rem] border border-indigo-100/50">
                                <div className="flex items-center gap-2 mb-1">
                                    <Tag className="w-3 h-3 text-indigo-400" />
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Sub Kegiatan</p>
                                </div>
                                <p className="font-bold text-indigo-900 text-sm">
                                    {data.subKegiatan?.nama || 'Tidak Diketahui'}
                                </p>
                            </div>
                        </div>

                        {/* SEKSI TUJUAN */}
                        <div className="mt-4 p-6 bg-slate-50/80 rounded-[2rem] border border-slate-100">
                            <div className="flex items-center gap-2 mb-2">
                                <MapPin className="w-3 h-3 text-slate-400" />
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lokasi Tujuan</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {data.tujuan && data.tujuan.length > 0 ? (
                                    data.tujuan.map((t, idx) => (
                                        <span key={idx} className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 shadow-sm">
                                            {t.namaKota}
                                        </span>
                                    ))
                                ) : (
                                    <p className="text-sm font-bold text-slate-400">-</p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                            <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">No. Surat Tugas</p>
                                <p className="font-bold text-slate-700 text-sm">{data.noSuratTugas || '-'}</p>
                            </div>
                            <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">No. SPPD</p>
                                <p className="font-bold text-slate-700 text-sm">{data.noSPPD || '-'}</p>
                            </div>
                        </div>
                    </div>

                    {/* --- DOKUMEN --- */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm">
                        <h3 className="font-bold text-slate-900 mb-6 flex items-center gap-3 text-sm">
                            <UploadCloud className="w-5 h-5 text-indigo-500" /> Dokumen Digital Utama
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {displayStatus === 'PENGAJUAN' ? (
                                <div className="col-span-2 p-10 border-2 border-dashed border-slate-100 rounded-[2.5rem] text-center">
                                    <FileText className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Dokumen muncul setelah disetujui</p>
                                </div>
                            ) : (
                                <>
{data.urlSuratTugas && (
                                    <a href={data.urlSuratTugas} target="_blank" className="group p-5 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between hover:bg-indigo-600 transition-all">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors"><FileText size={18} /></div>
                                            <div>
                                                <p className="text-[9px] font-black text-slate-400 group-hover:text-indigo-200 uppercase transition-colors">File Surat Tugas</p>
                                                <p className="text-xs font-bold text-slate-700 group-hover:text-white">ST-{data.id.slice(0, 5)}</p>
                                            </div>
                                        </div>
                                        <ExternalLink className="w-4 h-4 text-slate-300 group-hover:text-white" />
                                    </a>
                                    )}
                                    <a href={data.urlSPPD || `/dashboard/pengajuan/${data.id}/create-sppd`} target="_blank" className="group p-5 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between hover:bg-indigo-600 transition-all">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors"><FileText size={18} /></div>
                                            <div>
                                                <p className="text-[9px] font-black text-slate-400 group-hover:text-indigo-200 uppercase transition-colors">File SPPD</p>
                                                <p className="text-xs font-bold text-slate-700 group-hover:text-white">SPPD-{data.id.slice(0, 5)}</p>
                                            </div>
                                        </div>
                                        <ExternalLink className="w-4 h-4 text-slate-300 group-hover:text-white" />
                                    </a>
                                </>
                            )}
                        </div>
                    </div>

                    {/* --- TRANSPORTASI & HOTEL --- */}
                    <div className="space-y-6">
                        <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm">
                            <div className="px-8 py-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                                <h3 className="font-bold text-slate-900 flex items-center gap-3 text-sm"><Car className="w-5 h-5 text-indigo-500" /> Transportasi</h3>
                            </div>
                            <div className="p-8 space-y-4">
                                {data.kendaraan.length === 0 ? (
                                    <p className="text-center text-xs font-bold text-slate-300 uppercase py-4 tracking-widest">Tidak ada data transportasi</p>
                                ) : (
                                    data.kendaraan.map((v) => (
                                        <div key={v.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white rounded-3xl border border-slate-100 shadow-sm gap-4">
                                            <div className="flex items-center gap-4 min-w-0">
                                                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 shrink-0"><Car size={24} /></div>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <p className="text-sm font-bold text-slate-800">{v.namaTravel || '-'}</p>
                                                        <span className="text-[9px] font-black px-2 py-0.5 bg-slate-100 text-slate-400 rounded-md uppercase tracking-wider">{v.jenis}</span>
                                                    </div>
                                                    <p className="text-[11px] text-slate-500 font-medium">{v.dari} → {v.tujuan} ({v.pegawai?.nama})</p>
                                                    {v.tiketUrl && (
                                                        <a href={v.tiketUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 mt-2 text-[10px] font-bold text-indigo-600 hover:text-indigo-700 hover:underline">
                                                            <Ticket size={12} /> Lihat Tiket
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0">
                                                <p className="font-bold text-slate-900 text-sm">Rp {Number(v.harga).toLocaleString('id-ID')}</p>
                                                {v.tiketUrl && (
                                                    <a href={v.tiketUrl} target="_blank" rel="noopener noreferrer" className="p-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-colors" title="Lihat tiket">
                                                        <ExternalLink size={16} />
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm">
                            <div className="px-8 py-6 border-b border-slate-100 bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 flex items-center gap-3 text-sm"><Hotel className="w-5 h-5 text-amber-500" /> Penginapan</h3>
                            </div>
                            <div className="p-8 space-y-4">
                                {data.penginapan.length === 0 ? (
                                    <p className="text-center text-xs font-bold text-slate-300 uppercase py-4 tracking-widest">Tidak ada data hotel</p>
                                ) : (
                                    data.penginapan.map((h) => (
                                        <div key={h.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white rounded-3xl border border-slate-100 shadow-sm gap-4">
                                            <div className="flex items-center gap-4 min-w-0">
                                                <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 shrink-0"><Hotel size={24} /></div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-bold text-slate-800">{h.namaHotel}</p>
                                                    <p className="text-[11px] text-slate-500 font-medium">{h.kota} • {h.pegawai?.nama}</p>
                                                    {h.bookingUrl && (
                                                        <a href={h.bookingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 mt-2 text-[10px] font-bold text-amber-600 hover:text-amber-700 hover:underline">
                                                            <Ticket size={12} /> Lihat Bukti Bill
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0">
                                                <p className="font-bold text-slate-900 text-sm">Rp {Number(h.totalHarga).toLocaleString('id-ID')}</p>
                                                {h.bookingUrl && (
                                                    <a href={h.bookingUrl} target="_blank" rel="noopener noreferrer" className="p-2 bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-100 transition-colors" title="Lihat bukti bill">
                                                        <ExternalLink size={16} />
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* --- BIAYA TAMBAHAN --- */}
                        <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm">
                            <div className="px-8 py-6 border-b border-slate-100 bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 flex items-center gap-3 text-sm"><PlusCircle className="w-5 h-5 text-emerald-500" /> Biaya Tambahan Pegawai</h3>
                            </div>
                            <div className="p-8 space-y-4">
                                {data.biayaPegawai.length === 0 ? (
                                    <p className="text-center text-xs font-bold text-slate-300 uppercase py-4 tracking-widest">Tidak ada data biaya tambahan</p>
                                ) : (
                                    data.biayaPegawai.map((b) => (
                                        <div key={b.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white rounded-3xl border border-slate-100 shadow-sm gap-4">
                                            <div className="flex items-center gap-4 min-w-0">
                                                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 shrink-0"><PlusCircle size={24} /></div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-bold text-slate-800">{b.keterangan || 'Biaya Tambahan'}</p>
                                                    <p className="text-[11px] text-slate-500 font-medium">{b.pegawai?.nama}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0">
                                                <p className="font-bold text-slate-900 text-sm">Rp {Number(b.jumlah).toLocaleString('id-ID')}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* --- KOLOM KANAN --- */}
                <div className="space-y-6">
                    <div className="bg-[#0f172a] text-white rounded-[2.5rem] p-8 shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10"><UserCheck size={80} /></div>
                        <h3 className="font-bold mb-6 flex items-center gap-3 text-indigo-400 text-sm relative z-10 uppercase tracking-widest">Personel</h3>
                        <div className="space-y-3 relative z-10">
                            {data.pegawai.map((p) => (
                                <div key={p.pegawaiNip} className="p-4 bg-slate-800/40 rounded-3xl border border-slate-700/50 flex items-center gap-4 hover:bg-slate-800 transition-colors group">
                                    <div className="w-9 h-9 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-xs shrink-0">{p.pegawai.nama.charAt(0)}</div>
                                    <div className="min-w-0">
                                        <p className="font-bold text-xs truncate">{p.pegawai.nama}</p>
                                        <p className="text-[10px] text-slate-400 font-mono tracking-tighter">{p.pegawai.nip}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* PPTK Info */}
                        {rawData.pptk && (
                            <div className="mt-5 pt-5 border-t border-slate-700/50 relative z-10">
                                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-3">PPTK</p>
                                <div className="p-4 bg-slate-800/40 rounded-3xl border border-slate-700/50 flex items-center gap-4">
                                    <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-xs shrink-0">{rawData.pptk.nama.charAt(0)}</div>
                                    <div className="min-w-0">
                                        <p className="font-bold text-xs truncate">{rawData.pptk.nama}</p>
                                        <p className="text-[10px] text-slate-400 font-mono tracking-tighter">{rawData.pptk.nip}</p>
                                        <p className="text-[10px] text-slate-500 truncate">{rawData.pptk.jabatan}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm">
                        <h3 className="font-bold text-slate-900 mb-6 text-sm text-center uppercase tracking-widest opacity-60">Jadwal Dinas</h3>
                        <div className="space-y-4">
                            <div className="flex items-center gap-4 p-5 bg-slate-50 rounded-[2rem] border border-slate-100">
                                <CalendarDays className="w-8 h-8 text-indigo-500 opacity-40" />
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Total Durasi</p>
                                    <p className="font-black text-indigo-600 text-lg leading-none">{data.jumlahHari} <span className="text-xs text-slate-400">Hari</span></p>
                                </div>
                            </div>
                            <div className="px-4 py-2 border-l-2 border-indigo-100 ml-6 space-y-6 text-xs">
                                <div className="relative">
                                    <span className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-indigo-500"></span>
                                    <span className="text-slate-400 block uppercase font-black text-[9px] tracking-widest">Berangkat</span>
                                    <span className="font-bold text-slate-700">{new Date(data.tglMulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                </div>
                                <div className="relative">
                                    <span className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-slate-300"></span>
                                    <span className="text-slate-400 block uppercase font-black text-[9px] tracking-widest">Kembali</span>
                                    <span className="font-bold text-slate-700">{new Date(data.tglSelesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {displayStatus === 'PENCAIRAN' && (
                        <UploadKuitansiButton
                            id={data.id}
                            currentUrl={data.urlBuktiKuitansi ?? undefined}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}