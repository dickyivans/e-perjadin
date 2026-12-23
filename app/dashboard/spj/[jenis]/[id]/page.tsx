import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { sesiBelanja } from "../../../belanja/data";
import { daftarSpj } from "../../data";
import DaftarBerkas from "./DaftarBerkas";

export default async function SpjDetailPage({ params }: { params: Promise<{ jenis: string; id: string }> }) {
    const [{ boleh }, { jenis, id }] = await Promise.all([sesiBelanja(), params]);
    if (jenis !== "belanja" && jenis !== "perjadin") notFound();
    const [spj] = await daftarSpj(boleh, { jenis, id });
    if (!spj) notFound();
    const asal = jenis === "belanja" ? `/dashboard/belanja/${id}` : `/dashboard/pengajuan/${id}`;

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <Link href={`/dashboard/spj?bidang=${spj.bidangId}&tahun=${spj.tanggal.getUTCFullYear()}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                <ArrowLeft className="size-4" aria-hidden="true" /> Kelengkapan SPJ
            </Link>
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(22rem,1fr)_minmax(0,80rem)]">
            <div className="rounded-lg bg-white p-5">
                <h1 className="text-xl font-bold text-slate-900">{spj.uraian}</h1>
                <p className="mt-1 text-sm text-slate-600">
                    {jenis === "belanja" ? "Belanja" : "Perjalanan dinas"}, {spj.keterangan}, Rp {spj.jumlah.toLocaleString("id-ID")}
                </p>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                    {spj.lengkap ? "Semua berkas sudah lengkap." : `Kurang ${spj.kurang.length} dari ${spj.item.length} berkas.`}
                </p>
                <Link href={asal} prefetch={false} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 hover:underline">
                    Buka {jenis === "belanja" ? "rincian belanja" : "pengajuan"}
                </Link>
            </div>
            <DaftarBerkas jenis={jenis} id={id} item={spj.item} />
            </div>
        </div>
    );
}
