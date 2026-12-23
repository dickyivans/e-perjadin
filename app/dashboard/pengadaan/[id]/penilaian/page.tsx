import { Fragment } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { isoWib } from "@/lib/pejabat";
import { pejabatDinas } from "@/lib/pejabatDinas";
import { statusPengadaan } from "@/lib/pengadaan";
import { ASPEK, hitungPenilaian, SKOR, type Penilaian } from "@/lib/penilaian";
import TombolCetak from "../../../laporan/TombolCetak";
import { dataPersiapan } from "../data";
import { Data, KERTAS, Kop, TABEL, TandaTangan, tgl, uang } from "../dokumen/Surat";
import FormPenilaian from "./FormPenilaian";

const desimal = (n: number) => n.toLocaleString("id-ID", { minimumFractionDigits: 2 });
const isoTgl = (d: Date | null) => tgl(d?.toISOString().slice(0, 10) ?? "");

export default async function PenilaianPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const { paket, persiapan, subKegiatan, dinas } = await dataPersiapan(id);
    if (!paket.nilai) redirect(`/dashboard/pengadaan/${id}`);
    const penilaian = paket.penilaian as unknown as Penilaian | null;
    const hasil = penilaian && hitungPenilaian(penilaian.skor);
    const penilai = await pejabatDinas(dinas.id, "ADMIN_DINAS", penilaian?.tanggal || isoWib());
    const instansi = `${dinas.nama} Kabupaten Sanggau`;

    return (
        <div className={`mx-auto max-w-layar space-y-4 ${penilaian ? "min-[1920px]:grid min-[1920px]:grid-cols-2 min-[1920px]:items-start min-[1920px]:gap-4 print:block" : ""}`}>
            <style>{"@page { size: A4; margin: 12mm 15mm; }"}</style>
            <div className="space-y-4 print:hidden">
                <Link href={`/dashboard/pengadaan/${id}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                    <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke paket
                </Link>
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Penilaian kinerja penyedia</h1>
                    <p className="mt-1 text-sm text-slate-600">{paket.penyedia}, {paket.nama}</p>
                </div>
                <FormPenilaian id={id} awal={penilaian ?? { nomor: "", tanggal: "", alamat: "", skor: ASPEK.map(() => 0) }}
                    petunjukWaktu={paket.tglBast ? `Menurut BAST: ${statusPengadaan(paket).label}.` : "BAST belum diisi, jadi ketepatan waktunya belum bisa dihitung."} />
                {penilaian && (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 id="lembar" className="scroll-mt-24 text-base font-semibold text-slate-900">Lembar penilaian tersimpan</h2>
                        <TombolCetak />
                    </div>
                )}
            </div>
            {penilaian && hasil && (
                <article aria-label="Lembar penilaian" className={`${KERTAS} mx-auto max-w-4xl`}>
                    <div className="min-w-[40rem] px-px print:min-w-0">
                        <Kop dinas={dinas} />
                        <Data isi={[["Nomor", penilaian.nomor], ["Tanggal", tgl(penilaian.tanggal)], ["Hal", "Penilaian Kinerja Penyedia"]]} />
                        <div className="my-3 text-center font-bold">
                            <h2>LEMBAR PENILAIAN KINERJA PENYEDIA BARANG/JASA</h2>
                            <p>BARANG/PEKERJAAN KONSTRUKSI/JASA KONSULTANSI/JASA LAINNYA</p>
                            <p>TAHUN {subKegiatan.tahun}</p>
                        </div>
                        <Data isi={[
                            ["1. Perangkat Daerah", instansi], ["2. Nama Perusahaan", paket.penyedia], ["3. Alamat Perusahaan", penilaian.alamat], ["4. Paket Pekerjaan", paket.nama],
                            ["5. Lokasi Pekerjaan", persiapan?.lokasi || instansi], ["6. Nilai Kontrak", uang(Number(paket.nilai))],
                            ["7. Nomor Kontrak", `${paket.noKontrak}, tanggal ${isoTgl(paket.tglKontrak)}`], ["8. Jangka Waktu", `Sampai ${isoTgl(paket.tglSelesai)}`], ["9. Metode Pemilihan", paket.metode],
                        ]} />
                        <table className={`${TABEL} text-[9.5pt]`}>
                            <thead>
                                <tr><th rowSpan={2}>No.</th><th rowSpan={2}>Aspek Kinerja</th><th rowSpan={2} colSpan={2}>Indikator</th><th rowSpan={2}>Bobot (%)</th><th colSpan={3}>Kriteria dan Skor</th><th rowSpan={2}>Nilai Kinerja (4 x 5)</th></tr>
                                <tr>{SKOR.map((s, n) => <th key={s}>{s} ({n + 1})</th>)}</tr>
                                <tr><th>1</th><th>2</th><th colSpan={2}>3</th><th>4</th><th colSpan={3}>5</th><th>6</th></tr>
                            </thead>
                            <tbody>
                                {ASPEK.map((a, i) => (
                                    <Fragment key={a.nama}>
                                        {a.kriteria.map((k, n) => (
                                            <tr key={k}>
                                                {n === 0 && <><td rowSpan={3}>{i + 1}.</td><td rowSpan={3}>{a.nama}</td></>}
                                                <td>{n + 1}.</td><td>{k}</td>
                                                {n === 0 && (
                                                    <>
                                                        <td rowSpan={3} className="text-center">{a.bobot}%</td>
                                                        {SKOR.map((s, x) => <td key={s} rowSpan={3} className="text-center font-bold">{penilaian.skor[i] === x + 1 ? x + 1 : ""}</td>)}
                                                        <td rowSpan={3} className="text-center">{desimal(hasil.nilai[i])}</td>
                                                    </>
                                                )}
                                            </tr>
                                        ))}
                                    </Fragment>
                                ))}
                                <tr className="font-bold"><td colSpan={8}>Jumlah ({hasil.predikat})</td><td className="text-center">{desimal(hasil.total)}</td></tr>
                            </tbody>
                        </table>
                        <p className="mt-2 text-[9.5pt]">Ket: nilai kinerja 1 s.d. &lt;2 = Cukup, 2 s.d. &lt;3 = Baik, 3 = Sangat Baik.</p>
                        <TandaTangan atas={<><p>Sanggau, {tgl(penilaian.tanggal)}</p><p>Penilai,</p><p>Pengguna Anggaran</p></>} pejabat={penilai ?? undefined} />
                    </div>
                </article>
            )}
        </div>
    );
}
