import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Realisasi per id rekening: perjalanan dinas yang laporannya sudah dikirim + belanja lain. */
export async function realisasiPerRekening(db: Tx, rekening: Prisma.RekeningBelanjaWhereInput, kecualiBelanja?: string) {
    // Tipe hasil groupBy hilang pada client Prisma yang di-extend
    const [perjadin, belanja] = await Promise.all([
        db.pengajuan.groupBy({ by: ["rekeningId"], where: { status: "PENCAIRAN", rekening }, _sum: { totalBiayaRiil: true } }) as unknown as
            Promise<{ rekeningId: number; _sum: { totalBiayaRiil: unknown } }[]>,
        db.belanja.groupBy({ by: ["rekeningId"], where: { rekening, id: { not: kecualiBelanja } }, _sum: { jumlah: true } }) as unknown as
            Promise<{ rekeningId: number; _sum: { jumlah: unknown } }[]>,
    ]);
    const total = new Map<number, number>();
    for (const p of perjadin) total.set(p.rekeningId, Number(p._sum.totalBiayaRiil ?? 0));
    for (const b of belanja) total.set(b.rekeningId, (total.get(b.rekeningId) ?? 0) + Number(b._sum.jumlah ?? 0));
    return total;
}

/** Ubah pagu terpakai sebesar selisih (+ = terpakai bertambah) dan catat di log anggaran. */
export async function koreksiAnggaran(tx: Tx, subKegiatanId: number, pengajuanId: string | null, selisih: number, keterangan: string) {
    if (selisih === 0) return;
    await Promise.all([
        tx.subKegiatan.update({ where: { id: subKegiatanId }, data: { paguTerpakai: { increment: selisih } } }),
        tx.logAnggaran.create({
            data: {
                subKegiatanId,
                pengajuanId,
                jumlah: Math.abs(selisih),
                tipe: selisih > 0 ? "PENGURANGAN" : "PENAMBAHAN",
                keterangan,
            },
        }),
    ]);
}
