// app/dashboard/pengajuan/baru/page.tsx
import { prisma } from "@/lib/prisma";
import FormPengajuan from "./FormPengajuan";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Pegawai, PerangkatDaerah, Bidang, SubKegiatan } from "./types";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TambahPengajuanPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    const [pegawai, perangkatDaerah, bidang, rawSubKegiatan] = await Promise.all([
        prisma.pegawai.findMany({
            where: { perangkatDaerahId: session.perangkatDaerahId ?? undefined },
            orderBy: { nama: 'asc' }
        }),
        prisma.perangkatDaerah.findMany({ orderBy: { nama: 'asc' } }),
        prisma.bidang.findMany({ orderBy: { nama: 'asc' } }),
        prisma.subKegiatan.findMany({ orderBy: { nama: 'asc' } })
    ]);

    const subKegiatan = rawSubKegiatan.map(sk => ({
        ...sk,
        paguAnggaran: Number(sk.paguAnggaran),
        paguTerpakai: Number(sk.paguTerpakai)
    }));

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-20 p-4">
            <div className="flex items-center gap-4">
                <Link
                    href="/dashboard/pengajuan"
                    className="p-2.5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all shadow-sm group"
                >
                    <ArrowLeft className="w-5 h-5 text-slate-600 group-hover:-translate-x-1 transition-transform" />
                </Link>
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">Buat Perjalanan Dinas</h1>
                    <p className="text-sm text-slate-500 font-medium">Lengkapi formulir untuk menerbitkan surat tugas baru.</p>
                </div>
            </div>

            <FormPengajuan
                daftarPegawai={pegawai as unknown as Pegawai[]}
                daftarPD={perangkatDaerah as unknown as PerangkatDaerah[]}
                daftarBidang={bidang as unknown as Bidang[]}
                daftarSubKegiatan={subKegiatan as unknown as SubKegiatan[]}
                userPdId={session.perangkatDaerahId ?? null}
            />
        </div>
    );
}