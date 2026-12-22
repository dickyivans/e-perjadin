import { prisma } from "@/lib/prisma";
import { perkiraanPerRekening, realisasiPerRekening } from "@/lib/realisasi";
import { Pegawai, PerangkatDaerah, Bidang, SubKegiatan } from "./types";

// Data master untuk FormPengajuan (dipakai halaman baru & edit)
export async function loadFormData(perangkatDaerahId: number | null | undefined, pengajuanId?: string) {
    const [pegawai, perangkatDaerah, bidang, rawSubKegiatan, rawRekening, realisasi, perkiraan] = await Promise.all([
        prisma.pegawai.findMany({
            where: { perangkatDaerahId: perangkatDaerahId ?? undefined },
            select: { nip: true, nama: true, jabatan: true }, // dikirim ke browser, jangan ikutkan kolom lain
            orderBy: { nama: 'asc' }
        }),
        prisma.perangkatDaerah.findMany({ orderBy: { nama: 'asc' } }),
        prisma.bidang.findMany({ orderBy: { nama: 'asc' } }),
        prisma.subKegiatan.findMany({ orderBy: { nama: 'asc' } }),
        prisma.rekeningBelanja.findMany({ orderBy: { kode: 'asc' }, omit: { barang: true } }),
        realisasiPerRekening(prisma, {}),
        perkiraanPerRekening(prisma, {}, pengajuanId),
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
            realisasi: realisasi.get(r.id) ?? 0,
            dipesan: perkiraan.get(r.id) ?? 0,
        })),
    }));

    return {
        daftarPegawai: pegawai as unknown as Pegawai[],
        daftarPD: perangkatDaerah as unknown as PerangkatDaerah[],
        daftarBidang: bidang as unknown as Bidang[],
        daftarSubKegiatan: subKegiatan as unknown as SubKegiatan[],
    };
}
