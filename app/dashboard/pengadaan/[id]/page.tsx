import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { hitungPenilaian, type Penilaian } from "@/lib/penilaian";
import { susunBerkas, syaratPengadaan } from "@/lib/spj";
import { statusPengadaan } from "@/lib/pengadaan";
import { jumlahkan } from "@/lib/rencanaKas";
import { dataForm, sesiBelanja } from "../../belanja/data";
import DaftarBerkas from "../../spj/[jenis]/[id]/DaftarBerkas";
import FormPengadaan from "../FormPengadaan";

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const iso = (d: Date | null) => d?.toISOString().slice(0, 10) ?? "";

const ISI = {
    belanja: { orderBy: { tanggal: "asc" }, select: { id: true, tanggal: true, uraian: true, jumlah: true } },
    berkas: { select: { nama: true, url: true, tidakPerlu: true } },
    rekening: { select: { subKegiatan: { select: { id: true, tahun: true } } } },
} satisfies Prisma.PengadaanInclude;

export default async function PaketPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const { session, boleh } = await sesiBelanja();
    const [p, { daftarSub }] = await Promise.all([
        prisma.pengadaan.findFirst({ where: { id, rekening: { subKegiatan: boleh } }, include: ISI }) as unknown as Promise<Prisma.PengadaanGetPayload<{ include: typeof ISI }> | null>,
        dataForm(boleh, session.perangkatDaerahId),
    ]);
    if (!p) notFound();
    const { subKegiatan } = p.rekening;
    const status = statusPengadaan(p);
    const penilaian = p.penilaian as unknown as Penilaian | null;
    const kinerja = penilaian && hitungPenilaian(penilaian.skor);
    const nilai = Number(p.nilai ?? 0), dibayar = jumlahkan(p.belanja.map((b) => Number(b.jumlah)));

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <Link href={`/dashboard/pengadaan?tahun=${subKegiatan.tahun}&sub=${subKegiatan.id}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                <ArrowLeft className="size-4" aria-hidden="true" /> Daftar pengadaan
            </Link>
            <div>
                <h1 className="text-xl font-bold text-slate-900">{p.nama}</h1>
                <p className={`mt-1 text-sm font-semibold ${status.mendesak ? "text-red-700" : "text-slate-700"}`}>{status.label}</p>
            </div>

            <div className="grid items-start gap-4 xl:grid-cols-2">
            <div className="min-w-0 space-y-4">
            {(p.metode === "E-purchasing" || p.persiapan) && (
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-5">
                    <div>
                        <h2 className="text-base font-semibold text-slate-900">Dokumen persiapan e-purchasing</h2>
                        <p className="text-sm text-slate-600">Nota dinas, surat permohonan, spesifikasi teknis, berita acara, dan kertas kerja.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link href={`/dashboard/pengadaan/${id}/persiapan`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                            {p.persiapan ? "Ubah data" : "Isi data"}
                        </Link>
                        {p.persiapan && (
                            <Link href={`/dashboard/pengadaan/${id}/dokumen`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">
                                <FileText className="size-4" aria-hidden="true" /> Lihat dan cetak
                            </Link>
                        )}
                    </div>
                </section>
            )}

            {p.nilai && (
                <section aria-labelledby="judul-bayar" className="rounded-lg bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 id="judul-bayar" className="text-base font-semibold text-slate-900">Pembayaran</h2>
                            <p className="text-sm text-slate-600">{rupiah(dibayar)} dari {rupiah(nilai)}, sisa {rupiah(jumlahkan([nilai, -dibayar]))}</p>
                        </div>
                        {dibayar < nilai && (
                            <Link href={`/dashboard/belanja/baru?kontrak=${id}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                                <Plus className="size-4" aria-hidden="true" /> Catat pembayaran
                            </Link>
                        )}
                    </div>
                    {p.belanja.length > 0 && (
                        <ul className="mt-3 divide-y divide-slate-100">
                            {p.belanja.map((b) => (
                                <li key={b.id}>
                                    <Link href={`/dashboard/belanja/${b.id}`} prefetch={false} className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm hover:text-brand-700">
                                        <span className="min-w-0">
                                            <span className="line-clamp-1 font-semibold">{b.uraian}</span>
                                            <span className="block text-xs text-slate-600">{b.tanggal.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</span>
                                        </span>
                                        <span className="whitespace-nowrap font-semibold tabular-nums">{rupiah(Number(b.jumlah))}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            {p.nilai && (
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-5">
                    <div>
                        <h2 className="text-base font-semibold text-slate-900">Penilaian kinerja penyedia</h2>
                        <p className="text-sm text-slate-600">{kinerja ? `Nilai ${kinerja.total.toLocaleString("id-ID", { minimumFractionDigits: 2 })} (${kinerja.predikat}).` : "Diisi setelah pekerjaan selesai."}</p>
                    </div>
                    <Link href={`/dashboard/pengadaan/${id}/penilaian`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                        {kinerja ? "Lihat dan cetak" : "Isi penilaian"}
                    </Link>
                </section>
            )}

            <DaftarBerkas jenis="pengadaan" id={id} item={susunBerkas(syaratPengadaan(p), p.berkas).item} />
            </div>
            <FormPengadaan
                id={id}
                daftarSub={daftarSub}
                awal={{
                    rekeningId: p.rekeningId.toString(), nama: p.nama, metode: p.metode, kodeRup: p.kodeRup ?? "", hps: p.hps?.toString() ?? "", penyedia: p.penyedia ?? "",
                    noKontrak: p.noKontrak ?? "", tglKontrak: iso(p.tglKontrak), tglSelesai: iso(p.tglSelesai), nilai: p.nilai?.toString() ?? "", urlKontrak: p.urlKontrak ?? "",
                    noBast: p.noBast ?? "", tglBast: iso(p.tglBast), urlBast: p.urlBast ?? "",
                }}
            />
            </div>
        </div>
    );
}
