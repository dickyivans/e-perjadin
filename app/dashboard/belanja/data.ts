import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession, lingkupSubKegiatan, ROLE_PENYETUJU } from "@/lib/auth";
import { realisasiPerRekening } from "@/lib/realisasi";

/** Sesi yang boleh membuka halaman belanja; selain itu dialihkan. */
export async function sesiBelanja() {
    const session = await getSession();
    if (!session) redirect("/login?expired=1");
    if (!ROLE_PENYETUJU.includes(session.role)) redirect("/dashboard/pengajuan");
    return { session, boleh: lingkupSubKegiatan(session) };
}

const SUB = {
    id: true, nama: true, kodeKegiatan: true, tahun: true,
    rekening: { orderBy: { kode: "asc" }, select: { id: true, kode: true, uraian: true, pagu: true } },
} satisfies Prisma.SubKegiatanSelect;

/** Sub kegiatan yang sudah punya rincian DPA, dengan sisa tiap rekening. */
export async function dataForm(boleh: Prisma.SubKegiatanWhereInput, perangkatDaerahId: number, kecualiBelanja?: string) {
    const [sub, realisasi, pegawai] = await Promise.all([
        prisma.subKegiatan.findMany({
            where: { AND: [boleh, { rekening: { some: {} } }] },
            orderBy: [{ tahun: "desc" }, { nama: "asc" }],
            select: SUB,
        }) as unknown as Promise<Prisma.SubKegiatanGetPayload<{ select: typeof SUB }>[]>,
        realisasiPerRekening(prisma, { subKegiatan: boleh }, kecualiBelanja),
        prisma.pegawai.findMany({ where: { perangkatDaerahId }, orderBy: { nama: "asc" }, select: { nip: true, nama: true } }),
    ]);
    return {
        daftarSub: sub.map((s) => ({
            ...s,
            rekening: s.rekening.map((r) => ({ id: r.id, kode: r.kode, uraian: r.uraian, sisa: Number(r.pagu) - (realisasi.get(r.id) ?? 0) })),
        })),
        daftarPegawai: pegawai.map((p) => ({ nip: p.nip, nama: p.nama })),
    };
}
