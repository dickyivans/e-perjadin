import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { tahunValid } from "@/lib/anggaran";
import { sesiBelanja } from "../belanja/data";
import { daftarSpj } from "./data";

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const tanggal = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function SpjPage({ searchParams }: { searchParams: Promise<{ tahun?: string; sub?: string; status?: string }> }) {
    const [{ boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const tahunIni = new Date().getFullYear();
    const tahun = tahunValid(params.tahun) ? Number(params.tahun) : tahunIni;
    const subId = Number(params.sub) || undefined;
    const status = params.status === "lengkap" || params.status === "kurang" ? params.status : "";

    const [spj, daftarSub] = await Promise.all([
        daftarSpj({ AND: [boleh, { tahun, id: subId }] }),
        prisma.subKegiatan.findMany({ where: boleh, orderBy: { nama: "asc" }, select: { id: true, nama: true, tahun: true } }),
    ]);
    const daftarTahun = [...new Set([tahunIni, tahun, ...daftarSub.map((s) => s.tahun)])].sort();
    const kurang = spj.filter((s) => !s.lengkap);
    const tampil = status ? spj.filter((s) => s.lengkap === (status === "lengkap")) : spj;
    const kontrol = "min-h-11 w-full rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-900";

    return (
        <div className="mx-auto max-w-7xl space-y-4">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Kelengkapan SPJ</h1>
                <p className="text-sm text-slate-600">Berkas pertanggungjawaban tiap belanja dan perjalanan dinas yang laporan biayanya sudah dikirim.</p>
            </div>

            <form key={`${tahun}|${subId}|${status}`} className="grid grid-cols-1 gap-3 rounded-lg bg-white p-4 md:grid-cols-[8rem_1fr_12rem_auto]">
                <select name="tahun" aria-label="Tahun anggaran" defaultValue={tahun} className={kontrol}>
                    {daftarTahun.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select name="sub" aria-label="Sub kegiatan" defaultValue={subId ?? ""} className={kontrol}>
                    <option value="">Semua sub kegiatan</option>
                    {daftarSub.filter((s) => s.tahun === tahun).map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
                </select>
                <select name="status" aria-label="Kelengkapan" defaultValue={status} className={kontrol}>
                    <option value="">Semua status</option>
                    <option value="kurang">Belum lengkap</option>
                    <option value="lengkap">Lengkap</option>
                </select>
                <button type="submit" className="min-h-11 rounded-md bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-700">Terapkan</button>
            </form>

            <dl className="grid grid-cols-1 gap-x-8 gap-y-2 rounded-lg bg-white px-5 py-4 sm:grid-cols-3">
                {[
                    ["Lengkap", `${spj.length - kurang.length} dari ${spj.length}`],
                    ["Belum lengkap", kurang.length.toString()],
                    ["Nilai belum lengkap", rupiah(kurang.reduce((t, s) => t + s.jumlah, 0))],
                ].map(([label, nilai]) => (
                    <div key={label} className="flex items-baseline justify-between gap-3 sm:block">
                        <dt className="text-xs text-slate-600">{label}</dt>
                        <dd className="text-lg font-bold tabular-nums text-slate-900">{nilai}</dd>
                    </div>
                ))}
            </dl>

            <div className="overflow-hidden rounded-lg bg-white">
                {tampil.length === 0 ? (
                    <div className="px-6 py-16 text-center text-sm text-slate-600">
                        <p className="font-semibold text-slate-900">{spj.length ? "Tidak ada SPJ dengan status ini" : "Belum ada yang perlu dipertanggungjawabkan"}</p>
                        <p className="mt-1">{spj.length ? "Pilih status lain." : "Belanja yang dicatat dan perjalanan dinas yang selesai muncul di sini."}</p>
                    </div>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-100 text-xs text-slate-700">
                            <tr>
                                <th scope="col" className="px-5 py-3 font-semibold md:w-2/5">Kegiatan</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold lg:table-cell">Tanggal</th>
                                <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">Berkas yang kurang</th>
                                <th scope="col" className="px-5 py-3 text-right font-semibold">Jumlah</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {tampil.map((s) => {
                                const isi = s.lengkap
                                    ? <span className="inline-block rounded-sm bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">Lengkap</span>
                                    : <><span className="font-semibold text-red-700">Kurang {s.kurang.length}:</span> {s.kurang.join(", ")}</>;
                                return (
                                    <tr key={s.jenis + s.id} className="relative transition-colors hover:bg-slate-50">
                                        <td className="px-5 py-4">
                                            <Link href={`/dashboard/spj/${s.jenis}/${s.id}`} prefetch={false} className="line-clamp-2 font-semibold text-slate-900 after:absolute after:inset-0 hover:text-brand-700">{s.uraian}</Link>
                                            <p className="mt-1 text-xs text-slate-600">{s.jenis === "belanja" ? "Belanja" : "Perjalanan dinas"}, {s.keterangan}</p>
                                            <p className="mt-2 text-xs text-slate-700 md:hidden">{isi}</p>
                                        </td>
                                        <td className="hidden whitespace-nowrap px-5 py-4 text-slate-700 lg:table-cell">{tanggal(s.tanggal)}</td>
                                        <td className="hidden px-5 py-4 text-slate-700 md:table-cell">{isi}</td>
                                        <td className="whitespace-nowrap px-5 py-4 text-right font-semibold tabular-nums text-slate-900">{rupiah(s.jumlah)}</td>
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
