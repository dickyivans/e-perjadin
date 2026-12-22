import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { laporanAwal, type LaporanDinas } from "@/lib/laporanDinas";
import { isoWib } from "@/lib/pejabat";
import { prisma } from "@/lib/prisma";
import { bolehTulis, STATUS_BISA_LAPORAN } from "./data";
import FormLaporanDinas from "./FormLaporanDinas";

export const dynamic = "force-dynamic";

const PERJALANAN = {
    status: true, uraianKegiatan: true, asal: true, noSuratTugas: true, tglMulai: true, tglSelesai: true, laporan: true, perangkatDaerah: true,
    tujuan: { select: { namaKota: true } },
    pegawai: { orderBy: { urutan: "asc" }, select: { pegawaiNip: true, pegawai: { select: { nama: true } } } },
} satisfies Prisma.PengajuanSelect;

export default async function LaporanDinasPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const session = await getSession();
    if (!session) redirect("/login?expired=1");

    const p = await prisma.pengajuan.findUnique({
        where: { id },
        select: PERJALANAN,
    }) as unknown as Prisma.PengajuanGetPayload<{ select: typeof PERJALANAN }> | null;
    if (!p) notFound();
    if (!STATUS_BISA_LAPORAN.includes(p.status) || !bolehTulis(session, p.pegawai)) redirect(`/dashboard/pengajuan/${id}`);

    const tersimpan = p.laporan as unknown as LaporanDinas | null;
    return (
        <div className="mx-auto max-w-[1600px] space-y-4">
            <style>{"@page { size: A4; margin: 20mm 25mm; }"}</style>
            <div className="print:hidden">
                <Link href={`/dashboard/pengajuan/${id}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                    <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke perjalanan
                </Link>
                <h1 className="text-xl font-bold text-slate-900">Laporan perjalanan dinas</h1>
                <p className="mt-1 text-sm text-slate-600">{p.uraianKegiatan}</p>
            </div>
            <FormLaporanDinas
                id={id}
                tersimpan={!!tersimpan}
                awal={tersimpan ?? laporanAwal({ ...p, tujuan: p.tujuan.map((t) => t.namaKota) }, isoWib())}
                dinas={p.perangkatDaerah}
                pelaksana={p.pegawai.map((x) => ({ nip: x.pegawaiNip, nama: x.pegawai.nama }))}
            />
        </div>
    );
}
