import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { statusPengadaan } from "@/lib/pengadaan";
import { jumlahkan } from "@/lib/rencanaKas";
import { pilihSub, sesiBelanja } from "../belanja/data";
import PilihSub from "../PilihSub";

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const tanggal = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const KOLOM = {
    id: true, nama: true, metode: true, penyedia: true, hps: true, nilai: true, tglKontrak: true, tglSelesai: true, tglBast: true,
    belanja: { select: { jumlah: true } },
} satisfies Prisma.PengadaanSelect;

export default async function PengadaanPage({ searchParams }: { searchParams: Promise<{ tahun?: string; sub?: string }> }) {
    const [{ boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const { tahun, sub, daftarSub, daftarTahun } = await pilihSub(boleh, params);
    const paket = sub
        ? await (prisma.pengadaan.findMany({ where: { rekening: { subKegiatanId: sub.id } }, orderBy: [{ tglSelesai: "asc" }, { nama: "asc" }], select: KOLOM }) as unknown as
            Promise<Prisma.PengadaanGetPayload<{ select: typeof KOLOM }>[]>)
        : [];
    const baris = paket
        .map((p) => ({ ...p, status: statusPengadaan(p), nilaiKontrak: Number(p.nilai ?? 0), dibayar: jumlahkan(p.belanja.map((b) => Number(b.jumlah))) }))
        // Yang belum selesai di atas, urut batas selesai
        .sort((a, b) => Number(a.status.selesai) - Number(b.status.selesai));
    const totalNilai = jumlahkan(baris.map((b) => b.nilaiKontrak)), totalBayar = jumlahkan(baris.map((b) => b.dibayar));

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Pengadaan dan Kontrak</h1>
                    <p className="text-sm text-slate-600">Paket pengadaan dari rencana sampai serah terima, beserta pembayarannya.</p>
                </div>
                <Link href="/dashboard/pengadaan/baru" prefetch={false} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700">
                    <Plus className="size-4" aria-hidden="true" /> Tambah paket
                </Link>
            </div>

            <PilihSub tahun={tahun} sub={sub} daftarTahun={daftarTahun} daftarSub={daftarSub} />

            <dl className="grid grid-cols-1 gap-x-8 gap-y-2 rounded-lg bg-white px-5 py-4 sm:grid-cols-3">
                {[
                    ["Nilai kontrak", rupiah(totalNilai)],
                    ["Belum dibayar", rupiah(jumlahkan([totalNilai, -totalBayar]))],
                    ["Mendekati atau lewat batas", `${baris.filter((b) => b.status.mendesak).length} paket`],
                ].map(([label, nilai]) => (
                    <div key={label} className="flex items-baseline justify-between gap-3 sm:block">
                        <dt className="text-xs text-slate-600">{label}</dt>
                        <dd className="text-lg font-bold tabular-nums text-slate-900">{nilai}</dd>
                    </div>
                ))}
            </dl>

            <div className="overflow-hidden rounded-lg bg-white">
                {baris.length === 0 ? (
                    <div className="px-6 py-16 text-center text-sm text-slate-600">
                        <p className="font-semibold text-slate-900">{sub ? "Belum ada paket pengadaan" : `Belum ada sub kegiatan tahun ${tahun}`}</p>
                        <p className="mt-1">{sub ? "Tambahkan paket dari RUP, lalu lengkapi kontraknya setelah ditandatangani." : "Superadmin menambahkannya di Master Data, Sub Kegiatan."}</p>
                    </div>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-100 text-xs text-slate-700">
                            <tr>
                                <th scope="col" className="px-5 py-3 font-semibold md:w-2/5">Paket</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">Batas selesai</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold sm:table-cell">Status</th>
                                <th scope="col" className="px-5 py-3 text-right font-semibold">Nilai</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {baris.map((b) => {
                                const status = <span className={`inline-block rounded-sm px-3 py-1 text-xs font-semibold ${b.status.mendesak ? "bg-red-50 text-red-700" : b.status.selesai ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-800"}`}>{b.status.label}</span>;
                                return (
                                    <tr key={b.id} className="relative transition-colors hover:bg-slate-50">
                                        <td className="px-5 py-4">
                                            <Link href={`/dashboard/pengadaan/${b.id}`} prefetch={false} className="line-clamp-2 font-semibold text-slate-900 after:absolute after:inset-0 hover:text-brand-700">{b.nama}</Link>
                                            <p className="mt-1 text-xs text-slate-600">{b.metode}{b.penyedia && `, ${b.penyedia}`}</p>
                                            <p className="mt-2 sm:hidden">{status}</p>
                                        </td>
                                        <td className="hidden whitespace-nowrap px-5 py-4 text-slate-700 md:table-cell">{b.tglSelesai ? tanggal(b.tglSelesai) : "-"}</td>
                                        <td className="hidden px-5 py-4 sm:table-cell">{status}</td>
                                        <td className="px-5 py-4 text-right tabular-nums">
                                            <span className="whitespace-nowrap font-semibold text-slate-900">{b.nilai ? rupiah(b.nilaiKontrak) : b.hps ? `HPS ${rupiah(Number(b.hps))}` : "-"}</span>
                                            {b.nilai && <span className="mt-1 block text-xs text-slate-600">{b.dibayar >= b.nilaiKontrak ? "Lunas" : `Dibayar ${rupiah(b.dibayar)}`}</span>}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
