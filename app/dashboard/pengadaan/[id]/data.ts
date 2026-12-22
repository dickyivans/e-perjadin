import type { Prisma } from "@prisma/client";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Persiapan } from "@/lib/persiapan";
import { sesiBelanja } from "../../belanja/data";

const ISI = {
    rekening: { include: { subKegiatan: { include: { bidang: { include: { perangkatDaerah: true } } } } } },
} satisfies Prisma.PengadaanInclude;

/** Paket beserta dinas dan pegawainya, untuk form persiapan dan cetakannya. */
export async function dataPersiapan(id: string) {
    const { boleh } = await sesiBelanja();
    const paket = await (prisma.pengadaan.findFirst({ where: { id, rekening: { subKegiatan: boleh } }, include: ISI }) as unknown as Promise<Prisma.PengadaanGetPayload<{ include: typeof ISI }> | null>);
    if (!paket) notFound();
    const { subKegiatan, ...rekening } = paket.rekening;
    const { perangkatDaerah: dinas, ...bidang } = subKegiatan.bidang;
    const pegawai = await prisma.pegawai.findMany({
        where: { perangkatDaerahId: dinas.id }, orderBy: { nama: "asc" }, select: { nip: true, nama: true, jabatan: true, pangkatGol: true, role: true },
    });
    return { paket, persiapan: paket.persiapan as unknown as Persiapan | null, rekening, subKegiatan, bidang, dinas, pegawai };
}
