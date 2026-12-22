import { prisma } from "@/lib/prisma";
import FormPengajuan from "../../baru/FormPengajuan";
import { loadFormData } from "../../baru/data";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { STATUS_BISA_EDIT } from "@/lib/utils";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

const toDateInput = (d: Date) => d.toISOString().slice(0, 10);

export default async function EditPengajuanPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const session = await getSession();
    if (!session) redirect("/login?expired=1");

    const [pengajuan, formData] = await Promise.all([
        prisma.pengajuan.findUnique({
            where: { id },
            include: { tujuan: true, pegawai: true, subKegiatan: { select: { bidangId: true, tahun: true } } },
        }),
        loadFormData(session.perangkatDaerahId, id),
    ]);
    if (!pengajuan) notFound();
    // Pengajuan ditolak tidak bisa diedit (server action juga menolak)
    if (!STATUS_BISA_EDIT.includes(pengajuan.status)) redirect(`/dashboard/pengajuan/${id}`);

    const pegawai = [...pengajuan.pegawai].sort((a, b) => a.urutan - b.urutan).map(p => p.pegawaiNip);

    return (
        <div className="mx-auto max-w-[100rem] space-y-4">
            <div className="flex items-center gap-4">
                <Link
                    href={`/dashboard/pengajuan/${id}`}
                    aria-label="Kembali" className="inline-flex size-11 items-center justify-center rounded-md bg-white hover:bg-slate-50 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-slate-600" />
                </Link>
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Edit Perjalanan Dinas</h1>
                    <p className="text-sm text-slate-600">Ubah data perjalanan dinas. Jika laporan sudah dikirim, anggaran ikut dikoreksi.</p>
                </div>
            </div>

            <FormPengajuan
                {...formData}
                userPdId={session.perangkatDaerahId ?? null}
                initial={{
                    id: pengajuan.id,
                    pdId: pengajuan.perangkatDaerahId.toString(),
                    bidangId: pengajuan.subKegiatan.bidangId.toString(),
                    subKegiatanId: pengajuan.subKegiatanId.toString(),
                    tahun: pengajuan.subKegiatan.tahun,
                    rekeningId: pengajuan.rekeningId?.toString() ?? "",
                    perkiraanBiaya: pengajuan.perkiraanBiaya?.toString() ?? "",
                    sudahLapor: pengajuan.status === "PENCAIRAN",
                    uraian: pengajuan.uraianKegiatan,
                    tglMulai: toDateInput(pengajuan.tglMulai),
                    tglSelesai: toDateInput(pengajuan.tglSelesai),
                    tujuan: pengajuan.tujuan.map(t => t.namaKota),
                    jenisPerjadin: pengajuan.jenisPerjadin,
                    pegawai,
                    pptkNip: pengajuan.pptkNip ?? "",
                    penerimaNip: pengajuan.penerimaNip ?? "",
                    noSuratTugas: pengajuan.noSuratTugas === "-" ? "" : pengajuan.noSuratTugas,
                    noSPPD: pengajuan.noSPPD === "-" ? "" : pengajuan.noSPPD,
                }}
            />
        </div>
    );
}
