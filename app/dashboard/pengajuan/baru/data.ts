import { prisma } from "@/lib/prisma";
import type { RealisasiRekening } from "@/lib/anggaran";
import { Pegawai, PerangkatDaerah, Bidang, SubKegiatan } from "./types";

// Data master untuk FormPengajuan (dipakai halaman baru & edit)
export async function loadFormData(perangkatDaerahId: number | null | undefined) {
    const [pegawai, perangkatDaerah, bidang, rawSubKegiatan, rawRekening, realisasi] = await Promise.all([
        prisma.pegawai.findMany({
            where: { perangkatDaerahId: perangkatDaerahId ?? undefined },
            orderBy: { nama: 'asc' }
        }),
        prisma.perangkatDaerah.findMany({ orderBy: { nama: 'asc' } }),
        prisma.bidang.findMany({ orderBy: { nama: 'asc' } }),
        prisma.subKegiatan.findMany({ orderBy: { nama: 'asc' } }),
        prisma.rekeningBelanja.findMany({ orderBy: { kode: 'asc' } }),
        prisma.pengajuan.groupBy({
            by: ['rekeningId'],
            where: { rekeningId: { not: null }, status: 'PENCAIRAN' },
            _sum: { totalBiayaRiil: true },
        }) as unknown as Promise<RealisasiRekening[]>
    ]);

    const subKegiatan = rawSubKegiatan.map(sk => ({
        ...sk,
        paguAnggaran: Number(sk.paguAnggaran),
        paguTerpakai: Number(sk.paguTerpakai),
        rekening: rawRekening.filter(r => r.subKegiatanId === sk.id).map(r => ({
            id: r.id,
            kode: r.kode,
            uraian: r.uraian,
            pagu: Number(r.pagu),
            realisasi: Number(realisasi.find(x => x.rekeningId === r.id)?._sum.totalBiayaRiil ?? 0),
        })),
    }));

    return {
        daftarPegawai: pegawai as unknown as Pegawai[],
        daftarPD: perangkatDaerah as unknown as PerangkatDaerah[],
        daftarBidang: bidang as unknown as Bidang[],
        daftarSubKegiatan: subKegiatan as unknown as SubKegiatan[],
    };
}
