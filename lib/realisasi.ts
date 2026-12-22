import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { tolakLebih } from "@/lib/anggaran";
import { jumlahkan } from "@/lib/rencanaKas";
import { STATUS_GUGUR } from "@/lib/utils";

export type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Realisasi per id rekening: perjalanan dinas yang laporannya sudah dikirim + belanja lain. kecuali = id pengajuan atau belanja yang sedang diubah. */
export async function realisasiPerRekening(db: Tx, rekening: Prisma.RekeningBelanjaWhereInput, kecuali?: string) {
    // Tipe hasil groupBy hilang pada client Prisma yang di-extend
    const [perjadin, belanja] = await Promise.all([
        db.pengajuan.groupBy({ by: ["rekeningId"], where: { status: "PENCAIRAN", rekening, id: { not: kecuali } }, _sum: { totalBiayaRiil: true } }) as unknown as
            Promise<{ rekeningId: number; _sum: { totalBiayaRiil: unknown } }[]>,
        db.belanja.groupBy({ by: ["rekeningId"], where: { rekening, id: { not: kecuali } }, _sum: { jumlah: true } }) as unknown as
            Promise<{ rekeningId: number; _sum: { jumlah: unknown } }[]>,
    ]);
    const total = new Map<number, number>();
    for (const p of perjadin) total.set(p.rekeningId, Number(p._sum.totalBiayaRiil ?? 0));
    for (const b of belanja) total.set(b.rekeningId, (total.get(b.rekeningId) ?? 0) + Number(b._sum.jumlah ?? 0));
    return total;
}

/** Sisa satu rekening tanpa menghitung pengajuan `kecuali`. */
export async function sisaRekening(db: Tx, rekeningId: number, kecuali?: string) {
    const [rekening, realisasi] = await Promise.all([
        db.rekeningBelanja.findUniqueOrThrow({ where: { id: rekeningId }, select: { kode: true, pagu: true } }),
        realisasiPerRekening(db, { id: rekeningId }, kecuali),
    ]);
    return { kode: rekening.kode, sisa: jumlahkan([Number(rekening.pagu), -(realisasi.get(rekeningId) ?? 0)]) };
}

/** Batalkan transaksi bila biaya perjalanan dinas melebihi sisa rekeningnya. Tanpa rekening tidak diperiksa. */
export async function pastikanCukup(tx: Tx, rekeningId: number | null, pengajuanId: string, biaya: number) {
    if (!rekeningId) return;
    // Dikunci seperti simpan belanja, supaya dua penyimpanan bersamaan tidak sama-sama lolos
    await tx.$queryRaw`SELECT id FROM "RekeningBelanja" WHERE id = ${rekeningId} FOR UPDATE`;
    const { kode, sisa } = await sisaRekening(tx, rekeningId, pengajuanId);
    const pesan = tolakLebih(kode, sisa, biaya);
    if (pesan) throw new Error(pesan);
}

/** Perkiraan biaya per id rekening dari pengajuan yang masih berjalan, yaitu belum dilaporkan dan tidak ditolak atau dibatalkan. */
export async function perkiraanPerRekening(db: Tx, rekening: Prisma.RekeningBelanjaWhereInput, kecuali?: string) {
    const daftar = await (db.pengajuan.groupBy({
        by: ["rekeningId"], where: { status: { notIn: ["PENCAIRAN", ...STATUS_GUGUR] }, rekening, id: { not: kecuali } }, _sum: { perkiraanBiaya: true },
    }) as unknown as Promise<{ rekeningId: number; _sum: { perkiraanBiaya: unknown } }[]>);
    return new Map(daftar.map((p) => [p.rekeningId, Number(p._sum.perkiraanBiaya ?? 0)]));
}

/** Pesan penolakan bila perkiraan biaya tidak muat di sisa rekening setelah dikurangi perkiraan pengajuan lain; null bila muat. */
export async function cekPerkiraan(db: Tx, rekeningId: number | null, perkiraan: number, pengajuanId?: string) {
    if (!rekeningId) return null;
    await db.$queryRaw`SELECT id FROM "RekeningBelanja" WHERE id = ${rekeningId} FOR UPDATE`;
    const [{ kode, sisa }, dipesan] = await Promise.all([
        sisaRekening(db, rekeningId, pengajuanId),
        perkiraanPerRekening(db, { id: rekeningId }, pengajuanId),
    ]);
    return tolakLebih(kode, sisa, perkiraan, dipesan.get(rekeningId) ?? 0);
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
