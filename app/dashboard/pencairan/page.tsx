import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { kodeRekeningLengkap, tahunValid } from "@/lib/anggaran";
import { isoWib } from "@/lib/pejabat";
import { pejabatDinas } from "@/lib/pejabatDinas";
import { biayaPelaksana, gabungTujuan, JENIS_PENCAIRAN, type KelompokBayar } from "@/lib/pencairan";
import { BULAN } from "@/lib/rencanaKas";
import { sesiBelanja } from "../belanja/data";
import { kontrol } from "../PilihSub";
import Lembar from "./Lembar";

const SUB = { select: { kodeKegiatan: true } } as const;
const PERJADIN = {
    id: true, noSPPD: true, tglMulai: true, subKegiatan: SUB, rekening: { select: { kode: true } }, tujuan: { select: { namaKota: true } },
    pegawai: { select: { urutan: true, pegawai: { select: { nip: true, nama: true } } } },
    kendaraan: { select: { pegawaiNip: true, harga: true } }, penginapan: { select: { pegawaiNip: true, totalHarga: true } }, biayaPegawai: { select: { pegawaiNip: true, jumlah: true } },
} satisfies Prisma.PengajuanSelect;
const BELANJA = {
    id: true, tanggal: true, uraian: true, penerima: true, noBukti: true, jumlah: true, rekening: { select: { kode: true, subKegiatan: SUB } },
} satisfies Prisma.BelanjaSelect;

const tgl = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// Di rekap bendahara kode sub kegiatan dan rekening disambung titik, bukan "-" seperti di kuitansi
const kodeTitik = (sub: string, rekening?: string | null) => kodeRekeningLengkap(sub, rekening).replace("-", ".");

export default async function PencairanPage({ searchParams }: { searchParams: Promise<{ bulan?: string; tahun?: string; bidang?: string; jenis?: string }> }) {
    const [{ session, boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const hariIni = isoWib();
    const tahun = tahunValid(params.tahun) ? Number(params.tahun) : Number(hariIni.slice(0, 4));
    const bulan = BULAN[Number(params.bulan) - 1] ? Number(params.bulan) : Number(hariIni.slice(5, 7));
    const jenis = (Object.hasOwn(JENIS_PENCAIRAN, params.jenis ?? "") ? params.jenis : "perjadin") as keyof typeof JENIS_PENCAIRAN;
    const [daftarBidang, semuaSub] = await Promise.all([
        prisma.bidang.findMany({ where: { subKegiatan: { some: boleh } }, include: { perangkatDaerah: { select: { id: true, nama: true } } } }),
        prisma.subKegiatan.findMany({ where: boleh, select: { tahun: true } }),
    ]);
    const daftarTahun = [...new Set([tahun, Number(hariIni.slice(0, 4)), ...semuaSub.map((s) => s.tahun)])].sort();
    const bidang = daftarBidang.find((b) => b.id === Number(params.bidang)) ?? daftarBidang.find((b) => b.id === session.bidangId) ?? daftarBidang[0];

    return (
        <div className="mx-auto max-w-4xl space-y-4">
            <style>{"@page { size: A4; margin: 15mm; }"}</style>
            <div className="print:hidden">
                <h1 className="text-xl font-bold text-slate-900">Rekap Pencairan</h1>
                <p className="text-sm text-slate-600">Daftar pengeluaran per bulan untuk dilampirkan saat meminta pencairan ke bendahara.</p>
            </div>
            <form className="grid grid-cols-2 gap-3 rounded-lg bg-white p-4 md:grid-cols-[1fr_7rem_1.5fr_1fr_auto] print:hidden">
                <select name="bulan" aria-label="Bulan" defaultValue={bulan} className={kontrol}>{BULAN.map((b, i) => <option key={b} value={i + 1}>{b}</option>)}</select>
                <select name="tahun" aria-label="Tahun" defaultValue={tahun} className={kontrol}>{daftarTahun.map((t) => <option key={t}>{t}</option>)}</select>
                <select name="bidang" aria-label="Bidang" defaultValue={bidang?.id} className={`${kontrol} col-span-2 md:col-span-1`}>{daftarBidang.map((b) => <option key={b.id} value={b.id}>{b.nama}</option>)}</select>
                <select name="jenis" aria-label="Jenis pengeluaran" defaultValue={jenis} className={kontrol}>
                    <option value="perjadin">Perjalanan dinas</option><option value="belanja">Belanja lain</option><option value="semua">Semua</option>
                </select>
                <button type="submit" className="min-h-11 rounded-md bg-ink px-6 text-sm font-semibold text-white">Terapkan</button>
            </form>
            {bidang ? await isiLembar() : <p className="rounded-lg bg-white px-6 py-16 text-center text-sm text-slate-600">Belum ada sub kegiatan di bidang Anda.</p>}
        </div>
    );

    async function isiLembar() {
        const rentang = { gte: new Date(Date.UTC(tahun, bulan - 1, 1)), lt: new Date(Date.UTC(tahun, bulan, 1)) };
        const akhirBulan = new Date(Date.UTC(tahun, bulan, 0)).toISOString().slice(0, 10);
        const acuan = hariIni < akhirBulan ? hariIni : akhirBulan;
        const lingkup = { AND: [boleh, { bidangId: bidang.id }] };
        const dinas = bidang.perangkatDaerah;
        const [perjadin, belanja, pa, bendahara] = await Promise.all([
            jenis === "belanja" ? [] : prisma.pengajuan.findMany({ where: { status: "PENCAIRAN", tglMulai: rentang, subKegiatan: lingkup }, select: PERJADIN }) as unknown as
                Promise<Prisma.PengajuanGetPayload<{ select: typeof PERJADIN }>[]>,
            jenis === "perjadin" ? [] : prisma.belanja.findMany({ where: { tanggal: rentang, rekening: { subKegiatan: lingkup } }, select: BELANJA }) as unknown as
                Promise<Prisma.BelanjaGetPayload<{ select: typeof BELANJA }>[]>,
            pejabatDinas(dinas.id, "ADMIN_DINAS", acuan),
            pejabatDinas(dinas.id, "BENDAHARA_DINAS", acuan),
        ]);
        const kelompok: KelompokBayar[] = [
            ...perjadin.sort((a, b) => a.tglMulai.getTime() - b.tglMulai.getTime() || a.noSPPD.localeCompare(b.noSPPD)).map((p) => ({
                id: p.id, label: `SPPD ${p.noSPPD}`, tanggal: "", kode: kodeTitik(p.subKegiatan.kodeKegiatan, p.rekening?.kode),
                baris: p.pegawai.sort((a, b) => a.urutan - b.urutan).map(({ pegawai }) => ({
                    uraian: ["Dibayar Perj. Dinas a.n.", pegawai.nama, `ke ${gabungTujuan(p.tujuan.map((t) => t.namaKota))}`, "sesuai dengan SPPD", `NO: 000.1.2.3/${p.noSPPD}`, `tanggal ${tgl(p.tglMulai)}`],
                    jumlah: biayaPelaksana(p, pegawai.nip),
                })).filter((b) => b.jumlah > 0),
            })),
            ...belanja.sort((a, b) => a.tanggal.getTime() - b.tanggal.getTime()).map((b) => ({
                id: b.id, label: b.uraian, tanggal: tgl(b.tanggal), kode: kodeTitik(b.rekening.subKegiatan.kodeKegiatan, b.rekening.kode),
                baris: [{ uraian: [`Dibayar ${b.uraian}`, `kepada ${b.penerima}`, ...(b.noBukti ? [`NO: ${b.noBukti}`] : [])], jumlah: Number(b.jumlah) }],
            })),
        ].filter((k) => k.baris.length > 0);
        return (
            <Lembar key={`${tahun}-${bulan}-${bidang.id}-${jenis}`} judul={`${JENIS_PENCAIRAN[jenis]} ${/^bidang|sekretariat/i.test(bidang.nama) ? "" : "Bidang "}${bidang.nama}`} bulan={`${BULAN[bulan - 1].toUpperCase()} ${tahun}`}
                kepala={[["SKPD", dinas.nama], ["Pengguna Anggaran", pa?.nama ?? ""], ["Bendahara Pengeluaran", bendahara?.nama ?? ""]]} kelompok={kelompok} />
        );
    }
}
