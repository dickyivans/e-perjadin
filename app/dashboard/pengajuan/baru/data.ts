import { prisma } from "@/lib/prisma";
import { Pegawai, PerangkatDaerah, Bidang, SubKegiatan } from "./types";

// Data master untuk FormPengajuan (dipakai halaman baru & edit)
export async function loadFormData(perangkatDaerahId: number | null | undefined) {
    const [pegawai, perangkatDaerah, bidang, rawSubKegiatan] = await Promise.all([
        prisma.pegawai.findMany({
            where: { perangkatDaerahId: perangkatDaerahId ?? undefined },
            orderBy: { nama: 'asc' }
        }),
        prisma.perangkatDaerah.findMany({ orderBy: { nama: 'asc' } }),
        prisma.bidang.findMany({ orderBy: { nama: 'asc' } }),
        prisma.subKegiatan.findMany({ orderBy: { nama: 'asc' } })
    ]);

    const subKegiatan = rawSubKegiatan.map(sk => ({
        ...sk,
        paguAnggaran: Number(sk.paguAnggaran),
        paguTerpakai: Number(sk.paguTerpakai)
    }));

    return {
        daftarPegawai: pegawai as unknown as Pegawai[],
        daftarPD: perangkatDaerah as unknown as PerangkatDaerah[],
        daftarBidang: bidang as unknown as Bidang[],
        daftarSubKegiatan: subKegiatan as unknown as SubKegiatan[],
    };
}
