import { FileSpreadsheet } from "lucide-react";
import { bagian, PERIODE } from "@/lib/laporan";
import { BULAN } from "@/lib/rencanaKas";
import PilihSub, { kontrol } from "../PilihSub";
import { dataLaporan, type ParamLaporan } from "./data";
import TombolCetak from "./TombolCetak";

const rupiah = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
const persen = (n: number | null | undefined) => (n == null ? "-" : `${rupiah(n)}%`);

const TH = "px-2 py-2 font-semibold";
const TD = "px-2 py-2";
const TABEL = "w-full text-right text-xs tabular-nums [&_td]:border-b [&_td]:border-slate-200 [&_th]:border-b [&_th]:border-slate-200";
const JUDUL = "mb-2 break-after-avoid text-sm font-bold text-slate-900";

export default async function LaporanPage({ searchParams }: { searchParams: Promise<ParamLaporan> }) {
    const { tahun, sub, daftarSub, daftarTahun, periode, laporan } = await dataLaporan(await searchParams);
    return (
        <div className="mx-auto max-w-layar space-y-4">
            <style>{"@page { size: A4 landscape; margin: 12mm; }"}</style>
            <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Laporan</h1>
                    <p className="text-sm text-slate-600">Laporan fisik dan keuangan per bulan atau triwulan.</p>
                </div>
                {sub && laporan && (
                    <div className="flex flex-wrap gap-2">
                        <a href={`/dashboard/laporan/excel?tahun=${tahun}&sub=${sub.id}&periode=${periode.kode}`} download className="inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                            <FileSpreadsheet className="size-4" aria-hidden="true" /> Unduh Excel
                        </a>
                        <TombolCetak />
                    </div>
                )}
            </div>
            <PilihSub tahun={tahun} sub={sub} daftarTahun={daftarTahun} daftarSub={daftarSub}>
                <select key={periode.kode} name="periode" aria-label="Periode laporan" defaultValue={periode.kode} className={kontrol}>
                    {PERIODE.map((p) => <option key={p.kode} value={p.kode}>{p.label}</option>)}
                </select>
            </PilihSub>
            {laporan ? <IsiLaporan laporan={laporan} tahun={tahun} periode={periode} /> : (
                <div className="rounded-lg bg-white px-6 py-16 text-center text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">Belum ada sub kegiatan tahun {tahun}</p>
                    <p className="mt-1">Superadmin menambahkannya di Master Data, Sub Kegiatan.</p>
                </div>
            )}
        </div>
    );
}

type Data = Awaited<ReturnType<typeof dataLaporan>>;

function IsiLaporan({ laporan: l, tahun, periode }: { laporan: NonNullable<Data["laporan"]>; tahun: number; periode: Data["periode"] }) {
    const { baris, jumlah } = l.keuangan;
    const sampai = BULAN[periode.akhir - 1];
    return (
        <article className="space-y-6 rounded-lg bg-white p-5 text-slate-800 lg:p-8 print:rounded-none print:p-0">
            <header className="text-center">
                <h2 className="text-base font-bold uppercase text-slate-900">Laporan realisasi fisik dan keuangan</h2>
                <p className="text-sm font-semibold">{l.dinas} Kabupaten Sanggau</p>
                <p className="text-sm">{periode.label} Tahun Anggaran {tahun}</p>
            </header>
            <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-slate-600">Sub kegiatan</dt><dd className="font-semibold text-slate-900">{l.kode} {l.nama}</dd>
                <dt className="text-slate-600">Bidang</dt><dd>{l.bidang}</dd>
                <dt className="text-slate-600">Fisik</dt>
                <dd>
                    Realisasi {persen(l.realisasiFisik?.nilai)} dari target {persen(l.targetFisik?.nilai)}
                    {l.realisasiFisik && l.realisasiFisik.bulan < periode.akhir && ` (terakhir dilaporkan ${BULAN[l.realisasiFisik.bulan - 1]})`}
                </dd>
                <dt className="text-slate-600">Keuangan</dt><dd>Realisasi Rp {rupiah(jumlah.total)} dari pagu Rp {rupiah(jumlah.pagu)} ({persen(bagian(jumlah.total, jumlah.pagu) * 100)})</dd>
            </dl>

            <section>
                <h3 className={JUDUL}>Keuangan (Rp)</h3>
                <div className="overflow-x-auto print:overflow-visible">
                    <table className={`${TABEL} min-w-[56rem] print:min-w-0`}>
                        <thead className="bg-slate-100 align-bottom text-slate-700">
                            <tr>
                                <th scope="col" className={`${TH} text-left`}>Rekening</th>
                                <th scope="col" className={TH}>Pagu</th>
                                <th scope="col" className={TH}>Rencana s.d. {sampai}</th>
                                <th scope="col" className={TH}>Realisasi periode lalu</th>
                                <th scope="col" className={TH}>Realisasi periode ini</th>
                                <th scope="col" className={TH}>Realisasi s.d. {sampai}</th>
                                <th scope="col" className={TH}>%</th>
                                <th scope="col" className={TH}>Sisa pagu</th>
                            </tr>
                        </thead>
                        <tbody className="align-top">
                            {baris.map((b) => (
                                <tr key={b.kode || b.uraian} className="break-inside-avoid">
                                    <td className={`${TD} text-left`}>{b.kode && <span className="block text-slate-600">{b.kode}</span>}{b.uraian}</td>
                                    <td className={TD}>{rupiah(b.pagu)}</td>
                                    <td className={TD}>{rupiah(b.rencana)}</td>
                                    <td className={TD}>{rupiah(b.lalu)}</td>
                                    <td className={TD}>{rupiah(b.kini)}</td>
                                    <td className={TD}>{rupiah(b.total)}</td>
                                    <td className={TD}>{b.pagu > 0 ? rupiah(bagian(b.total, b.pagu) * 100) : "-"}</td>
                                    <td className={TD}>{rupiah(b.sisa)}</td>
                                </tr>
                            ))}
                            <tr className="break-inside-avoid font-bold text-slate-900">
                                <th scope="row" className={`${TD} text-left`}>Jumlah</th>
                                <td className={TD}>{rupiah(jumlah.pagu)}</td>
                                <td className={TD}>{rupiah(jumlah.rencana)}</td>
                                <td className={TD}>{rupiah(jumlah.lalu)}</td>
                                <td className={TD}>{rupiah(jumlah.kini)}</td>
                                <td className={TD}>{rupiah(jumlah.total)}</td>
                                <td className={TD}>{rupiah(bagian(jumlah.total, jumlah.pagu) * 100)}</td>
                                <td className={TD}>{rupiah(jumlah.sisa)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <section>
                <h3 className={JUDUL}>Fisik dan kendala (persen kumulatif sejak Januari)</h3>
                <div className="overflow-x-auto print:overflow-visible">
                    <table className={`${TABEL} min-w-[48rem] print:min-w-0`}>
                        <thead className="bg-slate-100 align-bottom text-slate-700">
                            <tr>
                                <th scope="col" className={`${TH} text-left`}>Bulan</th>
                                <th scope="col" className={TH}>Target fisik</th>
                                <th scope="col" className={TH}>Realisasi fisik</th>
                                <th scope="col" className={TH}>Keuangan</th>
                                <th scope="col" className={`${TH} w-[30%] text-left`}>Kendala</th>
                                <th scope="col" className={`${TH} w-[30%] text-left`}>Tindak lanjut</th>
                            </tr>
                        </thead>
                        <tbody className="align-top">
                            {l.bulan.map((b) => (
                                <tr key={b.nama} className="break-inside-avoid">
                                    <th scope="row" className={`${TD} text-left font-semibold`}>{b.nama}</th>
                                    <td className={TD}>{persen(b.target)}</td>
                                    <td className={TD}>{persen(b.realisasi)}</td>
                                    <td className={TD}>{persen(b.keuangan)}</td>
                                    <td className={`${TD} whitespace-pre-line break-words text-left`}>{b.kendala || "-"}</td>
                                    <td className={`${TD} whitespace-pre-line break-words text-left`}>{b.tindakLanjut || "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {l.indikator.length > 0 && (
                <section>
                    <h3 className={JUDUL}>Indikator keluaran</h3>
                    <table className={TABEL}>
                        <thead className="bg-slate-100 align-bottom text-slate-700">
                            <tr>
                                <th scope="col" className={`${TH} text-left`}>Indikator</th>
                                <th scope="col" className={TH}>Target setahun</th>
                                <th scope="col" className={TH}>Capaian s.d. {sampai}</th>
                                <th scope="col" className={TH}>%</th>
                            </tr>
                        </thead>
                        <tbody className="align-top">
                            {l.indikator.map((i) => (
                                <tr key={i.id} className="break-inside-avoid">
                                    <td className={`${TD} text-left`}>{i.nama}</td>
                                    <td className={TD}>{rupiah(i.target)} {i.satuan}</td>
                                    <td className={TD}>{i.capaian ? `${rupiah(i.capaian.nilai)} ${i.satuan}` : "-"}</td>
                                    <td className={TD}>{i.capaian ? rupiah(bagian(i.capaian.nilai, i.target) * 100) : "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            )}

            <div className="hidden break-inside-avoid grid-cols-2 pt-4 text-center text-sm print:grid">
                {[
                    { atas: "Mengetahui,", jabatan: "Pengguna Anggaran", nama: l.kepala?.nama, nip: l.kepala?.nip },
                    { atas: "Sanggau, ............................", jabatan: l.pelapor.jabatan, nama: l.pelapor.nama, nip: l.pelapor.nip },
                ].map((t) => (
                    <div key={t.atas}>
                        <p>{t.atas}</p>
                        <p>{t.jabatan}</p>
                        <p className="mt-16 font-bold underline">{t.nama ?? "................................"}</p>
                        <p>NIP {t.nip ?? "................................"}</p>
                    </div>
                ))}
            </div>
        </article>
    );
}
