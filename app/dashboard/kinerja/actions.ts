"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession, lingkupSubKegiatan, ROLE_PENYETUJU } from "@/lib/auth";
import { periksaKumulatif, periksaLaporan, periksaTarget, type LaporanInput, type TargetInput } from "@/lib/kinerja";
import type { Tx } from "@/lib/realisasi";

type Hasil = { error?: string };

/** Jalankan perubahan dalam transaksi, setelah memastikan sub kegiatannya boleh diubah sesi ini. */
async function ubahKinerja(subKegiatanId: number, kerja: (tx: Tx) => Promise<Hasil>): Promise<Hasil> {
    const session = await getSession();
    if (!session || !ROLE_PENYETUJU.includes(session.role)) return { error: "Anda tidak punya akses untuk mengubah kinerja." };
    if (!Number.isInteger(subKegiatanId)) return { error: "Sub kegiatan tidak valid." };
    try {
        return await prisma.$transaction(async (tx) => {
            // Kunci sub kegiatan supaya dua penyimpanan bersamaan tidak saling menimpa pemeriksaan
            await tx.$queryRaw`SELECT id FROM "SubKegiatan" WHERE id = ${subKegiatanId} FOR UPDATE`;
            const sub = await tx.subKegiatan.findFirst({ where: { AND: [{ id: subKegiatanId }, lingkupSubKegiatan(session)] }, select: { id: true } });
            if (!sub) return { error: "Sub kegiatan tidak ditemukan." };
            const hasil = await kerja(tx);
            if (!hasil.error) revalidatePath("/dashboard/kinerja");
            return hasil;
        }, { timeout: 15000, maxWait: 10000 });
    } catch (error) {
        console.error("UBAH_KINERJA_ERROR:", error);
        return { error: "Gagal menyimpan. Coba lagi." };
    }
}

/** Simpan target fisik 12 bulan dan daftar indikator sekaligus; indikator yang tidak dikirim dihapus beserta capaiannya. */
export async function simpanTarget(subKegiatanId: number, input: TargetInput): Promise<Hasil> {
    const hasil = periksaTarget(input);
    if (!hasil.data) return { error: hasil.error };
    const { fisik, indikator } = hasil.data;

    return ubahKinerja(subKegiatanId, async (tx) => {
        const lama = await tx.indikatorKinerja.findMany({ where: { subKegiatanId }, select: { id: true } });
        const dipakai = indikator.flatMap((i) => i.id ?? []);
        if (dipakai.some((id) => !lama.some((l) => l.id === id))) return { error: "Daftar indikator sudah berubah. Muat ulang halaman." };

        await tx.indikatorKinerja.deleteMany({ where: { subKegiatanId, id: { notIn: dipakai } } });
        for (const { id, ...data } of indikator) {
            if (id === undefined) await tx.indikatorKinerja.create({ data: { ...data, subKegiatanId } });
            else await tx.indikatorKinerja.update({ where: { id }, data });
        }
        for (const [i, targetFisik] of fisik.entries()) {
            const kunci = { subKegiatanId, bulan: i + 1 };
            // Bulan yang tidak bertarget tidak perlu dibuatkan baris
            if (targetFisik === null) await tx.kinerjaBulanan.updateMany({ where: kunci, data: { targetFisik } });
            else await tx.kinerjaBulanan.upsert({ where: { subKegiatanId_bulan: kunci }, create: { ...kunci, targetFisik }, update: { targetFisik } });
        }
        return {};
    });
}

/** Simpan laporan satu bulan: realisasi fisik, kendala, tindak lanjut, dan capaian indikator. */
export async function simpanLaporan(subKegiatanId: number, input: LaporanInput): Promise<Hasil> {
    const hasil = periksaLaporan(input);
    if (!hasil.data) return { error: hasil.error };
    const { bulan, capaian, ...data } = hasil.data;

    return ubahKinerja(subKegiatanId, async (tx) => {
        const [bulanan, indikator] = await Promise.all([
            tx.kinerjaBulanan.findMany({ where: { subKegiatanId }, select: { bulan: true, realisasiFisik: true } }),
            tx.indikatorKinerja.findMany({ where: { subKegiatanId }, select: { id: true } }),
        ]);
        if (capaian.some((c) => !indikator.some((i) => i.id === c.indikatorId))) return { error: "Daftar indikator sudah berubah. Muat ulang halaman." };
        const persen: (number | null)[] = Array(12).fill(null);
        for (const b of bulanan) persen[b.bulan - 1] = b.realisasiFisik === null ? null : Number(b.realisasiFisik);
        persen[bulan - 1] = data.realisasiFisik;
        const turun = periksaKumulatif(persen);
        if (turun) return { error: turun };

        const kunci = { subKegiatanId, bulan };
        await tx.kinerjaBulanan.upsert({ where: { subKegiatanId_bulan: kunci }, create: { ...kunci, ...data }, update: data });
        await tx.capaianIndikator.deleteMany({ where: { bulan, indikatorId: { in: capaian.map((c) => c.indikatorId) } } });
        await tx.capaianIndikator.createMany({
            data: capaian.flatMap((c) => (c.nilai === null ? [] : { indikatorId: c.indikatorId, bulan, nilai: c.nilai })),
        });
        return {};
    });
}
