import { prisma } from "@/lib/prisma";
import FormPengajuan from "./FormPengajuan";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TambahPengajuanPage() {
    // Ambil data referensi untuk dikirim ke Client Component
    const [pegawai, perangkatDaerah] = await Promise.all([
        prisma.pegawai.findMany({
            orderBy: { nama: 'asc' }
        }),
        prisma.perangkatDaerah.findMany({
            orderBy: { nama: 'asc' }
        })
    ]);

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-20">
            {/* --- HEADER --- */}
            <div className="flex items-center gap-4">
                <Link href="/dashboard/pengajuan" className="p-2.5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all shadow-sm group">
                    <ArrowLeft className="w-5 h-5 text-slate-600 group-hover:-translate-x-1 transition-transform" />
                </Link>
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">Buat Pengajuan Baru</h1>
                    <p className="text-sm text-slate-500 font-medium">Lengkapi formulir untuk menerbitkan surat tugas baru.</p>
                </div>
            </div>

            <FormPengajuan
                daftarPegawai={pegawai}
                daftarPD={perangkatDaerah}
            />
        </div>
    );
}