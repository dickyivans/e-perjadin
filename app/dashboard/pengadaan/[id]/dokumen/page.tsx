import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { catatanPersiapan, SURAT } from "@/lib/persiapan";
import TombolCetak from "../../../laporan/TombolCetak";
import { dataPersiapan } from "../data";
import { DOKUMEN, type BahanSurat } from "./Surat";

export default async function DokumenPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ jenis?: string }> }) {
    const [{ id }, { jenis }] = await Promise.all([params, searchParams]);
    const { persiapan, ...data } = await dataPersiapan(id);
    if (!persiapan) redirect(`/dashboard/pengadaan/${id}/persiapan`);
    const bahan: BahanSurat = { ...data, p: persiapan, pptk: data.pegawai.find((x) => x.nip === persiapan.pptkNip), pa: data.pegawai.find((x) => x.nip === persiapan.paNip) };
    const dipilih = SURAT.filter((s) => s.kode === jenis);
    const tampil = dipilih.length ? dipilih : SURAT;
    const catatan = catatanPersiapan(persiapan, data.paket);

    return (
        <div className="mx-auto max-w-4xl space-y-4">
            <style>{"@page { size: A4; margin: 15mm; }"}</style>
            <div className="space-y-4 print:hidden">
                <Link href={`/dashboard/pengadaan/${id}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                    <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke paket
                </Link>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-xl font-bold text-slate-900">Dokumen persiapan e-purchasing</h1>
                    <div className="flex flex-wrap gap-2">
                        <Link href={`/dashboard/pengadaan/${id}/persiapan`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                            <Pencil className="size-4" aria-hidden="true" /> Ubah data
                        </Link>
                        <TombolCetak />
                    </div>
                </div>
                <nav aria-label="Pilih dokumen" className="flex flex-wrap gap-2">
                    {[{ kode: "", label: "Semua" }, ...SURAT].map((s) => {
                        const aktif = s.kode === (dipilih[0]?.kode ?? "");
                        return (
                            <Link key={s.kode} href={`/dashboard/pengadaan/${id}/dokumen${s.kode && `?jenis=${s.kode}`}`} prefetch={false} aria-current={aktif ? "page" : undefined}
                                className={`inline-flex min-h-11 items-center rounded-md px-5 text-sm font-semibold ${aktif ? "bg-ink text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}>
                                {s.label}
                            </Link>
                        );
                    })}
                </nav>
                {catatan.length > 0 && (
                    <div className="rounded-lg bg-amber-50 p-5 text-sm text-amber-900">
                        <h2 className="font-semibold">Periksa sebelum dicetak</h2>
                        <ul className="mt-1 list-disc space-y-1 pl-5">{catatan.map((c) => <li key={c}>{c}</li>)}</ul>
                    </div>
                )}
            </div>
            {tampil.map(({ kode, label }) => {
                const Isi = DOKUMEN[kode];
                return (
                    <article key={kode} aria-label={label} className="overflow-x-auto break-after-page rounded-lg bg-white p-5 font-[Cambria,'Times_New_Roman',serif] text-[11pt] leading-snug text-black last:break-after-auto lg:p-12 print:overflow-visible print:rounded-none print:p-0">
                        <div className="min-w-[40rem] px-px print:min-w-0"><Isi {...bahan} /></div>
                    </article>
                );
            })}
        </div>
    );
}
