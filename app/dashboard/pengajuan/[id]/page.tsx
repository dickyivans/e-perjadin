import { prisma } from "@/lib/prisma";
import { ArrowLeft, Pencil, Car, FileText, AlertCircle, ExternalLink, FolderCheck, Hotel, NotebookPen, PlusCircle, Receipt } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getDisplayStatus, STATUS_BISA_EDIT, type PengajuanStatusInput } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ApprovalButtons } from "@/app/dashboard/pengajuan/[id]/ApprovalButtons";
import { BatalkanButton } from "@/app/dashboard/pengajuan/[id]/BatalkanButton";
import { ReportingButtons } from "@/app/dashboard/pengajuan/[id]/ReportingButtons";
import type { PengajuanDetailData } from "@/app/dashboard/pengajuan/[id]/types";
import { UploadKuitansiButton } from "@/app/dashboard/pengajuan/[id]/UploadKuitansiButton";
import { getSession, ROLE_PENYETUJU } from "@/lib/auth";
import { sisaRekening } from "@/lib/realisasi";
import { bolehTulis, STATUS_BISA_LAPORAN } from "./laporan/data";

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

    const canApprove = ROLE_PENYETUJU.includes(session.role);

    const rawData = await prisma.pengajuan.findUnique({
        where: { id: id },
        omit: { laporan: true },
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
            penerima: true,
            rekening: true,
        }
    });

    if (!rawData) notFound();
    const rekening = rawData.rekeningId ? await sisaRekening(prisma, rawData.rekeningId, id) : null;
    rawData.pegawai.sort((a, b) => a.urutan - b.urutan); // urutan sesuai pilihan di form

    /** * PERBAIKAN ISSUE DECIMAL:
     * Mengonversi objek Prisma (termasuk Decimal) menjadi Plain Object
     * agar bisa dilewatkan ke Client Component (ReportingButtons).
     */
    const data = JSON.parse(JSON.stringify(rawData)) as PengajuanDetailData;

    const displayStatus = getDisplayStatus(data as PengajuanStatusInput);

    const tanggal = (d: string | Date) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const tombol = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors";
    const sekunder = `${tombol} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;
    const orang = [
        ...data.pegawai.map((p) => ({ peran: "Pelaksana", nama: p.pegawai.nama, nip: p.pegawai.nip })),
        ...(rawData.pptk ? [{ peran: "PPTK", nama: rawData.pptk.nama, nip: rawData.pptk.nip }] : []),
        ...(rawData.penerima ? [{ peran: "Penerima kuitansi total", nama: rawData.penerima.nama, nip: rawData.penerima.nip }] : []),
    ];

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <Link href="/dashboard/pengajuan" prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                <ArrowLeft className="size-4" aria-hidden="true" /> Daftar perjalanan dinas
            </Link>

            <header className="space-y-4 rounded-lg bg-white p-5">
                <StatusBadge status={displayStatus} />
                <div>
                    <h1 className="max-w-4xl text-xl font-bold leading-snug text-slate-900">{data.uraianKegiatan}</h1>
                    <p className="mt-1 text-sm text-slate-600">{data.perangkatDaerah.nama}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {displayStatus === 'PENGAJUAN' && <ApprovalButtons id={data.id} canApprove={canApprove} />}
                    {displayStatus === 'PELAPORAN' && (
                        <ReportingButtons id={data.id} pegawai={data.pegawai.map((p) => p.pegawai)} data={data} rekening={rekening} />
                    )}
                    {displayStatus === 'PENCAIRAN' && (
                        <>
                            <Link href={`/dashboard/pengajuan/${data.id}/create-kuitansi`} prefetch={false} className={`${tombol} bg-brand-600 text-white hover:bg-brand-700`}>
                                <Receipt className="size-4" aria-hidden="true" /> Buat kuitansi
                            </Link>
                            <ReportingButtons id={data.id} pegawai={data.pegawai.map((p) => p.pegawai)} data={data} mode="edit" rekening={rekening} />
                            {canApprove && (
                                <Link href={`/dashboard/spj/perjadin/${data.id}`} prefetch={false} className={sekunder}>
                                    <FolderCheck className="size-4" aria-hidden="true" /> Kelengkapan SPJ
                                </Link>
                            )}
                        </>
                    )}
                    {['PENGAJUAN', 'PERJALANAN_DINAS'].includes(displayStatus) && (
                        <Link href={`/dashboard/pengajuan/${data.id}/create-sppd`} prefetch={false} className={sekunder}>
                            <FileText className="size-4" aria-hidden="true" /> Buat dokumen SPPD
                        </Link>
                    )}
                    {STATUS_BISA_LAPORAN.includes(data.status) && bolehTulis(session, rawData.pegawai) && (
                        <Link href={`/dashboard/pengajuan/${data.id}/laporan`} prefetch={false} className={sekunder}>
                            <NotebookPen className="size-4" aria-hidden="true" /> Laporan perjalanan
                        </Link>
                    )}
                    {canApprove && ['PERJALANAN_DINAS', 'PELAPORAN'].includes(data.status) && <BatalkanButton id={data.id} />}
                    {STATUS_BISA_EDIT.includes(data.status) && (
                        <Link href={`/dashboard/pengajuan/${data.id}/edit`} prefetch={false} className={sekunder}>
                            <Pencil className="size-4" aria-hidden="true" /> Edit data
                        </Link>
                    )}
                </div>
                {displayStatus === 'PELAPORAN' && (
                    <p className="flex items-start gap-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
                        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        Perjalanan sudah selesai. Lengkapi biaya riil agar kuitansi bisa dibuat. Berkas laporan opsional.
                    </p>
                )}
            </header>

            <div className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-4 lg:col-span-2">
                    <section className="rounded-lg bg-white p-5">
                        <h2 className="mb-4 text-base font-semibold text-slate-900">Rincian penugasan</h2>
                        <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
                            {[
                                ["Bidang", data.subKegiatan?.bidang?.nama],
                                ["Sub kegiatan", data.subKegiatan?.nama],
                                ["Rekening belanja", data.rekening && `${data.rekening.kode} ${data.rekening.uraian}`],
                                ["Perkiraan biaya", data.perkiraanBiaya && `Rp ${Number(data.perkiraanBiaya).toLocaleString("id-ID")}`],
                                ["Tahun anggaran", data.subKegiatan?.tahun],
                                ["Tujuan", data.tujuan.map((t) => t.namaKota).join(", ")],
                                ["Lama perjalanan", `${data.jumlahHari} hari`],
                                ["Berangkat", tanggal(data.tglMulai)],
                                ["Kembali", tanggal(data.tglSelesai)],
                                ["Nomor surat tugas", data.noSuratTugas],
                                ["Nomor SPPD", data.noSPPD],
                            ].map(([label, nilai]) => (
                                <div key={label}>
                                    <dt className="text-xs text-slate-600">{label}</dt>
                                    <dd className="mt-0.5 font-semibold text-slate-900">{nilai || "-"}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <Biaya judul="Transportasi" icon={Car} kosong="Belum ada biaya transportasi." baris={data.kendaraan.map((v) => ({
                        id: v.id, nama: v.namaTravel || v.jenis, detail: `${v.jenis}, ${v.dari} ke ${v.tujuan}`, pegawai: v.pegawai?.nama, jumlah: Number(v.harga), url: v.tiketUrl, labelUrl: "Lihat tiket",
                    }))} />
                    <Biaya judul="Penginapan" icon={Hotel} kosong="Belum ada biaya penginapan." baris={data.penginapan.map((h) => ({
                        id: h.id, nama: h.namaHotel, detail: h.kota, pegawai: h.pegawai?.nama, jumlah: Number(h.totalHarga), url: h.bookingUrl, labelUrl: "Lihat bill",
                    }))} />
                    <Biaya judul="Biaya tambahan" icon={PlusCircle} kosong="Belum ada biaya tambahan." baris={data.biayaPegawai.map((b) => ({
                        id: b.id, nama: b.keterangan || "Biaya tambahan", detail: "", pegawai: b.pegawai?.nama, jumlah: Number(b.jumlah),
                    }))} />
                </div>

                <div className="space-y-4">
                    <section className="rounded-lg bg-white p-5">
                        <h2 className="mb-2 text-base font-semibold text-slate-900">Personel</h2>
                        <ul className="divide-y divide-slate-100">
                            {orang.map((o) => (
                                <li key={o.peran + o.nip} className="py-3 text-sm last:pb-0">
                                    <p className="font-semibold text-slate-900">{o.nama}</p>
                                    <p className="text-xs text-slate-600">{o.peran}, NIP {o.nip}</p>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="rounded-lg bg-white p-5">
                        <h2 className="mb-2 text-base font-semibold text-slate-900">Dokumen</h2>
                        {displayStatus === 'PENGAJUAN' ? (
                            <p className="text-sm text-slate-600">Surat tugas dan SPPD muncul di sini setelah pengajuan disetujui.</p>
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {[
                                    ["Surat tugas", data.urlSuratTugas],
                                    ["SPPD", data.urlSPPD || `/dashboard/pengajuan/${data.id}/create-sppd`],
                                    ["Laporan", data.urlLaporan],
                                ].map(([label, url]) => url && (
                                    <li key={label}>
                                        <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-between text-sm font-semibold text-slate-900 hover:text-brand-700">
                                            {label} <ExternalLink className="size-4" aria-label="buka di tab baru" />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {displayStatus === 'PENCAIRAN' && (
                        <UploadKuitansiButton id={data.id} currentUrl={data.urlBuktiKuitansi ?? undefined} />
                    )}
                </div>
            </div>
        </div>
    );
}

interface BarisBiaya {
    id: string | number;
    nama: string;
    detail: string;
    pegawai?: string;
    jumlah: number;
    url?: string | null;
    labelUrl?: string;
}

function Biaya({ judul, icon: Icon, kosong, baris }: { judul: string; icon: LucideIcon; kosong: string; baris: BarisBiaya[] }) {
    const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;
    return (
        <section className="rounded-lg bg-white p-5">
            <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-brand-600 text-white" aria-hidden="true"><Icon className="size-[18px]" /></span>
                <h2 className="text-base font-semibold text-slate-900">{judul}</h2>
                {baris.length > 0 && <p className="ml-auto font-bold tabular-nums text-slate-900">{rupiah(baris.reduce((t, b) => t + b.jumlah, 0))}</p>}
            </div>
            {baris.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">{kosong}</p>
            ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                    {baris.map((b) => (
                        <li key={b.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                            <div className="min-w-0">
                                <p className="font-semibold text-slate-900">{b.nama}</p>
                                <p className="text-xs text-slate-600">{[b.pegawai, b.detail].filter(Boolean).join(", ")}</p>
                                {b.url && <a href={b.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block py-1 text-xs font-semibold text-brand-700 hover:underline">{b.labelUrl}</a>}
                            </div>
                            <p className="shrink-0 tabular-nums text-slate-900">{rupiah(b.jumlah)}</p>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
