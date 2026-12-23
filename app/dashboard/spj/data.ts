import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { susunBerkas, syaratBelanja, syaratPerjadin, type JenisSpj } from "@/lib/spj";

const BERKAS = { select: { nama: true, url: true, tidakPerlu: true } } as const;

const BELANJA = {
    id: true, tanggal: true, uraian: true, penerima: true, metode: true, jumlah: true, ppn: true, pph: true, urlBukti: true, berkas: BERKAS,
    pengadaan: { select: { urlKontrak: true, urlBast: true } }, rekening: { select: { subKegiatan: { select: { bidangId: true } } } },
} satisfies Prisma.BelanjaSelect;

const PERJADIN = {
    id: true, tglMulai: true, uraianKegiatan: true, noSPPD: true, totalBiayaRiil: true,
    urlSuratTugas: true, urlSPPD: true, urlLaporan: true, urlBuktiKuitansi: true, berkas: BERKAS, subKegiatan: { select: { bidangId: true } },
} satisfies Prisma.PengajuanSelect;

/** Semua SPJ dalam lingkup: belanja yang tercatat dan perjalanan dinas yang laporan biayanya sudah dikirim. */
export async function daftarSpj(subKegiatan: Prisma.SubKegiatanWhereInput, satu?: { jenis: JenisSpj; id: string }) {
    // shortcut: seluruh SPJ setahun dimuat sekaligus karena kelengkapan dihitung di sini, pindahkan ke query bila sudah ribuan
    const [belanja, perjadin] = await Promise.all([
        satu?.jenis === "perjadin" ? [] : prisma.belanja.findMany({ where: { id: satu?.id, rekening: { subKegiatan } }, select: BELANJA }) as unknown as
            Promise<Prisma.BelanjaGetPayload<{ select: typeof BELANJA }>[]>,
        satu?.jenis === "belanja" ? [] : prisma.pengajuan.findMany({ where: { id: satu?.id, status: "PENCAIRAN", subKegiatan }, select: PERJADIN }) as unknown as
            Promise<Prisma.PengajuanGetPayload<{ select: typeof PERJADIN }>[]>,
    ]);
    return [
        ...belanja.map((b) => ({
            jenis: "belanja" as JenisSpj, id: b.id, tanggal: b.tanggal, uraian: b.uraian, keterangan: `${b.penerima}, ${b.metode}`, jumlah: Number(b.jumlah), bidangId: b.rekening.subKegiatan.bidangId,
            ...susunBerkas(syaratBelanja(b), b.berkas),
        })),
        ...perjadin.map((p) => ({
            jenis: "perjadin" as JenisSpj, id: p.id, tanggal: p.tglMulai, uraian: p.uraianKegiatan, keterangan: `SPPD ${p.noSPPD}`, jumlah: Number(p.totalBiayaRiil ?? 0), bidangId: p.subKegiatan.bidangId,
            ...susunBerkas(syaratPerjadin(p), p.berkas),
        })),
    ].sort((a, b) => b.tanggal.getTime() - a.tanggal.getTime());
}
