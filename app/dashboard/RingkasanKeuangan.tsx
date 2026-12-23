import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { FolderCheck, Handshake } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { isoWib } from "@/lib/pejabat";
import { statusPengadaan } from "@/lib/pengadaan";
import { BULAN, jumlahkan } from "@/lib/rencanaKas";
import { daftarSpj } from "./spj/data";
import Strip from "./Strip";

const PAKET = {
    id: true, nama: true, penyedia: true, nilai: true, tglKontrak: true, tglSelesai: true, tglBast: true, belanja: { select: { jumlah: true } },
} satisfies Prisma.PengadaanSelect;

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
const KARTU = "rounded-lg bg-white p-5";
const JUDUL = "text-sm font-semibold text-slate-900";
const BARIS = "flex items-center justify-between gap-4 rounded-md px-2 py-3 hover:bg-slate-50";
const MAKS = 5;

/** Bagian Ringkasan untuk admin: rencana kas, pengadaan, dan kelengkapan SPJ setahun. */
export default async function RingkasanKeuangan({ tahun, lingkup }: { tahun: number; lingkup: Prisma.SubKegiatanWhereInput }) {
    const subKegiatan = { AND: [lingkup, { tahun }] };
    const [rencanaKas, paket, spj] = await Promise.all([
        prisma.rencanaKas.findMany({ where: { rekening: { subKegiatan } }, select: { bulan: true, jumlah: true } }),
        prisma.pengadaan.findMany({ where: { rekening: { subKegiatan } }, select: PAKET }) as unknown as Promise<Prisma.PengadaanGetPayload<{ select: typeof PAKET }>[]>,
        daftarSpj(subKegiatan),
    ]);
    const hariIni = isoWib(), tahunIni = Number(hariIni.slice(0, 4));
    // Bulan terakhir yang sudah berjalan; 0 bila tahun anggarannya belum mulai
    const berjalan = tahun < tahunIni ? 12 : tahun > tahunIni ? 0 : Number(hariIni.slice(5, 7));

    const kas = BULAN.map((nama) => ({ nama, rencana: 0, realisasi: 0 }));
    for (const k of rencanaKas) kas[k.bulan - 1].rencana += Number(k.jumlah);
    // Setiap belanja dan perjalanan dinas yang sudah dilaporkan punya SPJ, jadi jumlahnya sama dengan realisasi
    for (const s of spj) kas[s.tanggal.getUTCMonth()].realisasi += s.jumlah;
    const puncak = Math.max(1, ...kas.flatMap((k) => [k.rencana, k.realisasi]));
    const rencanaKini = jumlahkan(kas.slice(0, berjalan).map((k) => k.rencana)), realisasiKini = jumlahkan(kas.slice(0, berjalan).map((k) => k.realisasi));
    const adaRencana = kas.some((k) => k.rencana > 0);

    const kontrak = paket
        .map((p) => ({ ...p, status: statusPengadaan(p), sisa: p.nilai === null ? 0 : jumlahkan([Number(p.nilai), ...p.belanja.map((b) => -Number(b.jumlah))]) }))
        .sort((a, b) => (a.tglSelesai?.getTime() ?? Infinity) - (b.tglSelesai?.getTime() ?? Infinity));
    const belumSelesai = kontrak.filter((p) => !p.status.selesai);
    const kurang = spj.filter((s) => !s.lengkap);

    return (
        <>
            <div className="grid gap-4 min-[2200px]:grid-cols-2">
            <div className={`${KARTU} flex flex-col`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h3 className={JUDUL}>Rencana kas dan realisasi per bulan, {tahun}</h3>
                    <Link href={`/dashboard/rencana-kas?tahun=${tahun}`} prefetch={false} className="text-sm font-semibold text-brand-700 hover:underline">Buka Rencana Kas</Link>
                </div>
                {berjalan > 0 && (
                    <p className="mt-1 text-sm text-slate-600">
                        Sampai {BULAN[berjalan - 1]}: realisasi <strong className="text-slate-900">{rupiah(realisasiKini)}</strong>
                        {adaRencana ? <> dari rencana <strong className="text-slate-900">{rupiah(rencanaKini)}</strong></> : ". Rencana kas belum diisi"}.
                    </p>
                )}
                <ol className="mt-5 flex min-h-48 flex-1 items-end gap-1 border-b border-slate-200 sm:gap-3">
                    {kas.map((k) => (
                        <li key={k.nama} title={`${k.nama}\nRencana ${rupiah(k.rencana)}\nRealisasi ${rupiah(k.realisasi)}`} className="flex min-w-0 flex-1 items-end justify-center gap-0.5 self-stretch hover:bg-slate-50">
                            <span className="sr-only">{k.nama}: rencana {rupiah(k.rencana)}, realisasi {rupiah(k.realisasi)}</span>
                            <span aria-hidden="true" className="w-full max-w-5 rounded-t-[4px] bg-slate-500" style={{ height: `${(k.rencana / puncak) * 100}%` }} />
                            <span aria-hidden="true" className="w-full max-w-5 rounded-t-[4px] bg-brand-600" style={{ height: `${(k.realisasi / puncak) * 100}%` }} />
                        </li>
                    ))}
                </ol>
                <div className="mt-1 flex gap-1 text-xs text-slate-600 sm:gap-3" aria-hidden="true">
                    {BULAN.map((b) => <span key={b} className="min-w-0 flex-1 text-center">{b.slice(0, 3)}</span>)}
                </div>
                <div className="mt-4 flex gap-5 text-xs text-slate-700" aria-hidden="true">
                    <span className="flex items-center gap-2"><span className="h-2 w-4 rounded-sm bg-slate-500" /> Rencana</span>
                    <span className="flex items-center gap-2"><span className="h-2 w-4 rounded-sm bg-brand-600" /> Realisasi</span>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <section aria-labelledby="judul-pengadaan" className="flex flex-col gap-4">
                    <Strip id="judul-pengadaan" icon={Handshake} judul="Pengadaan" metrik={[
                        ["Belum selesai", `${belumSelesai.length} dari ${kontrak.length}`],
                        ["Belum dibayar", rupiah(jumlahkan(kontrak.map((p) => p.sisa)))],
                    ]} />
                    <div className={`${KARTU} flex-1`}>
                        <Atas judul="Paket yang belum selesai" href={`/dashboard/pengadaan?tahun=${tahun}`} />
                        {belumSelesai.length === 0 ? <Kosong>{kontrak.length ? "Semua paket sudah selesai." : "Belum ada paket pengadaan tahun ini."}</Kosong> : (
                            <ul className="divide-y divide-slate-100">
                                {belumSelesai.slice(0, MAKS).map((p) => (
                                    <li key={p.id}>
                                        <Link href={`/dashboard/pengadaan/${p.id}`} prefetch={false} className={BARIS}>
                                            <span className="min-w-0"><span className="line-clamp-1 text-sm font-semibold text-slate-900">{p.nama}</span><span className="line-clamp-1 text-xs text-slate-600">{p.penyedia ?? "Penyedia belum ada"}</span></span>
                                            <span className={`shrink-0 text-xs font-semibold ${p.status.mendesak ? "text-red-700" : "text-slate-700"}`}>{p.status.label}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </section>

                <section aria-labelledby="judul-spj" className="flex flex-col gap-4">
                    <Strip id="judul-spj" icon={FolderCheck} judul="SPJ" metrik={[
                        ["Lengkap", `${spj.length - kurang.length} dari ${spj.length}`],
                        ["Belum lengkap", rupiah(jumlahkan(kurang.map((s) => s.jumlah)))],
                    ]} />
                    <div className={`${KARTU} flex-1`}>
                        <Atas judul="SPJ yang belum lengkap" href={`/dashboard/spj?bidang=semua&tahun=${tahun}&status=kurang`} />
                        {kurang.length === 0 ? <Kosong>{spj.length ? "Semua SPJ sudah lengkap." : "Belum ada belanja atau perjalanan dinas yang perlu dipertanggungjawabkan."}</Kosong> : (
                            <ul className="divide-y divide-slate-100">
                                {/* Terlama dulu, karena paling mendesak dilengkapi */}
                                {kurang.slice(-MAKS).reverse().map((s) => (
                                    <li key={s.jenis + s.id}>
                                        <Link href={`/dashboard/spj/${s.jenis}/${s.id}`} prefetch={false} className={BARIS}>
                                            <span className="min-w-0"><span className="line-clamp-1 text-sm font-semibold text-slate-900">{s.uraian}</span><span className="line-clamp-1 text-xs text-slate-600">{s.kurang.join(", ")}</span></span>
                                            <span className="shrink-0 text-xs font-semibold text-red-700">Kurang {s.kurang.length}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </section>
            </div>
            </div>
        </>
    );
}

function Atas({ judul, href }: { judul: string; href: string }) {
    return (
        <div className="mb-3 flex items-center justify-between gap-4">
            <h3 className={JUDUL}>{judul}</h3>
            <Link href={href} prefetch={false} className="text-sm font-semibold text-brand-700 hover:underline">Lihat semua</Link>
        </div>
    );
}

function Kosong({ children }: { children: React.ReactNode }) {
    return <p className="py-8 text-center text-sm text-slate-600">{children}</p>;
}
