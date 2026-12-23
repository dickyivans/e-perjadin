import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FolderCheck, Printer } from "lucide-react";
import { prisma } from "@/lib/prisma";
import FormBelanja from "../FormBelanja";
import { dataForm, sesiBelanja } from "../data";

export default async function BelanjaPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const { session, boleh } = await sesiBelanja();
    const [belanja, data] = await Promise.all([
        prisma.belanja.findFirst({ where: { id, rekening: { subKegiatan: boleh } } }),
        dataForm(boleh, session.perangkatDaerahId, id),
    ]);
    if (!belanja) notFound();

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <Link href={`/dashboard/belanja?bidang=${data.daftarSub.find((s) => s.rekening.some((r) => r.id === belanja.rekeningId))?.bidangId}&tahun=${belanja.tanggal.getUTCFullYear()}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                <ArrowLeft className="size-4" aria-hidden="true" /> Daftar belanja
            </Link>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-slate-900">Rincian belanja</h1>
                <div className="flex flex-wrap gap-2">
                    <Link href={`/dashboard/belanja/${id}/kuitansi`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                        <Printer className="size-4" aria-hidden="true" /> Cetak kuitansi
                    </Link>
                    <Link href={`/dashboard/spj/belanja/${id}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                        <FolderCheck className="size-4" aria-hidden="true" /> Kelengkapan SPJ
                    </Link>
                </div>
            </div>
            <FormBelanja
                id={id}
                {...data}
                awal={{
                    rekeningId: belanja.rekeningId.toString(),
                    tanggal: belanja.tanggal.toISOString().slice(0, 10),
                    uraian: belanja.uraian,
                    penerima: belanja.penerima,
                    noBukti: belanja.noBukti ?? "",
                    metode: belanja.metode,
                    jumlah: belanja.jumlah.toString(),
                    ppn: belanja.ppn.toString(),
                    pph: belanja.pph.toString(),
                    pptkNip: belanja.pptkNip ?? "",
                    urlBukti: belanja.urlBukti ?? "",
                    pengadaanId: belanja.pengadaanId ?? "",
                }}
            />
        </div>
    );
}
