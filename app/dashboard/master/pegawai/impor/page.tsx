import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import FormImpor from "./FormImpor";

export default async function ImporPegawaiPage() {
    const session = await getSession();
    if (session?.role !== "SUPERADMIN") redirect("/dashboard");
    const { perangkatDaerahId } = session;
    const [pegawai, bidang] = await Promise.all([
        prisma.pegawai.findMany({ where: { perangkatDaerahId }, orderBy: { nama: "asc" }, select: { nip: true, nama: true, jabatan: true, pangkatGol: true } }),
        prisma.bidang.findMany({ where: { perangkatDaerahId }, orderBy: { nama: "asc" }, select: { id: true, nama: true } }),
    ]);
    return (
        <div className="space-y-4">
            <Link href="/dashboard/master/pegawai" prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                <ArrowLeft className="size-4" aria-hidden="true" /> Master pegawai
            </Link>
            <div>
                <h1 className="text-xl font-bold text-slate-900">Impor pegawai dari SIPEDAS</h1>
                <p className="text-sm text-slate-600">Untuk {session.perangkatDaerah.nama}. Peran, bidang, dan kata sandi pegawai yang sudah ada tidak berubah.</p>
            </div>
            <FormImpor pegawai={pegawai} bidang={bidang} />
        </div>
    );
}
