import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hargaBaris, type BarangDpa } from "@/lib/anggaran";
import { realisasiPerRekening } from "@/lib/realisasi";
import { jumlahkan } from "@/lib/rencanaKas";
import { pilihSub, sesiBelanja } from "../belanja/data";
import PilihSub from "../PilihSub";
import LayarPenuh from "./LayarPenuh";

const angka = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
const jumlahAwal = (b: BarangDpa) => (b.awal ? hargaBaris(b.awal).jumlah : 0);
const TH = "px-3 py-2.5 font-semibold";
const TD = "whitespace-nowrap px-3 py-2.5";

export default async function DpaPage({ searchParams }: { searchParams: Promise<{ tahun?: string; sub?: string }> }) {
    const [{ session, boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const { tahun, sub, daftarSub, daftarTahun } = await pilihSub(boleh, params);

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Rincian DPA</h1>
                    <p className="text-sm text-slate-600">Pagu, realisasi, dan rincian barang tiap rekening.</p>
                </div>
                {session.role === "SUPERADMIN" && (
                    <Link href="/dashboard/master/sub-kegiatan" prefetch={false} className="inline-flex min-h-11 items-center rounded-md bg-white px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50">Ubah di Sub Kegiatan</Link>
                )}
            </div>
            <PilihSub tahun={tahun} sub={sub} daftarTahun={daftarTahun} daftarSub={daftarSub} />
            {sub ? <IsiDpa key={sub.id} id={sub.id} /> : (
                <p className="rounded-lg bg-white px-6 py-16 text-center text-sm text-slate-600">Belum ada sub kegiatan tahun {tahun}.</p>
            )}
        </div>
    );
}

async function IsiDpa({ id }: { id: number }) {
    const [sub, daftar, terpakai] = await Promise.all([
        prisma.subKegiatan.findUniqueOrThrow({ where: { id }, select: { nama: true, kodeKegiatan: true, tahun: true, bidang: { select: { nama: true } } } }),
        prisma.rekeningBelanja.findMany({ where: { subKegiatanId: id }, orderBy: { kode: "asc" } }),
        realisasiPerRekening(prisma, { subKegiatanId: id }),
    ]);
    const rekening = daftar.map((r) => {
        const barang = r.barang as unknown as BarangDpa[];
        const pagu = Number(r.pagu), realisasi = terpakai.get(r.id) ?? 0;
        // Perubahan DPA mencatat nilai awal semua barang, jadi yang tanpa nilai awal adalah barang baru. Pagu tanpa rincian barang tidak punya catatan.
        const sebelum = barang.length ? jumlahkan(barang.map(jumlahAwal)) : null;
        return { id: r.id, kode: r.kode, uraian: r.uraian, barang, pagu, realisasi, sebelum };
    });
    const berubah = rekening.some((r) => r.barang.some((b) => b.awal));
    const total = (k: "pagu" | "realisasi") => jumlahkan(rekening.map((r) => r[k]));
    const sebelum = rekening.map((r) => r.sebelum);

    return (
        <LayarPenuh>
            <h2 className="text-base font-semibold text-slate-900">{sub.nama}</h2>
            <p className="mt-1 text-sm text-slate-600">{sub.kodeKegiatan}, {sub.bidang.nama}, tahun anggaran {sub.tahun}</p>
            {rekening.length === 0 ? (
                <p className="clear-both py-12 text-center text-sm text-slate-600">Rincian DPA belum diisi. Superadmin mengisinya di Master Data, Sub Kegiatan.</p>
            ) : (
                <div className="clear-both overflow-x-auto pt-4">
                    <table className="w-full min-w-[60rem] text-right text-sm tabular-nums text-slate-700">
                        <thead className="bg-slate-100 text-xs">
                            <tr>
                                <th scope="col" className={`${TH} rounded-l-sm text-left`}>Uraian</th>
                                <th scope="col" className={TH}>Volume</th>
                                <th scope="col" className={TH}>Harga satuan (Rp)</th>
                                <th scope="col" className={TH}>PPN (Rp)</th>
                                {berubah && <th scope="col" className={TH}>Sebelum (Rp)</th>}
                                <th scope="col" className={TH}>{berubah ? "Sesudah (Rp)" : "Jumlah (Rp)"}</th>
                                <th scope="col" className={TH}>Realisasi (Rp)</th>
                                <th scope="col" className={`${TH} rounded-r-sm`}>Sisa (Rp)</th>
                            </tr>
                        </thead>
                        {rekening.map((r) => (
                            <tbody key={r.id} className="border-b border-slate-200 align-top">
                                <tr className="font-semibold text-slate-900">
                                    <th scope="rowgroup" colSpan={4} className="px-3 pb-2.5 pt-4 text-left font-semibold"><span className="mr-3 text-brand-700">{r.kode}</span>{r.uraian}</th>
                                    {berubah && <td className={`${TD} pt-4`}>{r.sebelum === null ? "-" : angka(r.sebelum)}</td>}
                                    <td className={`${TD} pt-4`}>{angka(r.pagu)}</td>
                                    <td className={`${TD} pt-4`}>{angka(r.realisasi)}</td>
                                    <td className={`${TD} pt-4`}>{angka(jumlahkan([r.pagu, -r.realisasi]))}</td>
                                </tr>
                                {r.barang.map((b) => {
                                    const h = hargaBaris(b);
                                    return (
                                        <tr key={b.id} className="border-t border-slate-100">
                                            <td className="py-2.5 pl-8 pr-3 text-left">
                                                <p className="text-slate-900">{b.uraian}</p>
                                                {b.spesifikasi && <p className="break-words text-xs text-slate-600">{b.spesifikasi}</p>}
                                            </td>
                                            <td className={TD}>{angka(b.volume)} {b.satuan}</td>
                                            <td className={TD}>{angka(b.harga)}</td>
                                            <td className={TD}>{angka(h.ppn)}</td>
                                            {berubah && <td className={TD}>{angka(jumlahAwal(b))}</td>}
                                            <td className={TD}>{angka(h.jumlah)}</td>
                                            <td /><td />
                                        </tr>
                                    );
                                })}
                            </tbody>
                        ))}
                        <tfoot className="font-bold text-slate-900">
                            <tr>
                                <th scope="row" colSpan={4} className="px-3 py-4 text-left">Jumlah</th>
                                {berubah && <td className={`${TD} py-4`}>{sebelum.includes(null) ? "-" : angka(jumlahkan(sebelum as number[]))}</td>}
                                <td className={`${TD} py-4`}>{angka(total("pagu"))}</td>
                                <td className={`${TD} py-4`}>{angka(total("realisasi"))}</td>
                                <td className={`${TD} py-4`}>{angka(jumlahkan([total("pagu"), -total("realisasi")]))}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}
        </LayarPenuh>
    );
}
