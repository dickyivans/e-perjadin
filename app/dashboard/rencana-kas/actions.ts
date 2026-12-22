"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession, lingkupSubKegiatan, ROLE_PENYETUJU } from "@/lib/auth";
import { jumlahkan, periksaRencanaKas } from "@/lib/rencanaKas";

/** Simpan rencana kas semua rekening satu sub kegiatan sekaligus. */
export async function simpanRencanaKas(subKegiatanId: number, input: unknown): Promise<{ error?: string }> {
    const session = await getSession();
    if (!session || !ROLE_PENYETUJU.includes(session.role)) return { error: "Anda tidak punya akses untuk mengubah rencana kas." };
    if (!Number.isInteger(subKegiatanId)) return { error: "Sub kegiatan tidak valid." };
    const hasil = periksaRencanaKas(input);
    if ("error" in hasil) return hasil;
    const { data } = hasil;

    try {
        return await prisma.$transaction(async (tx) => {
            // Kunci rekening supaya pagu tidak berubah selama rencana diperiksa
            await tx.$queryRaw`SELECT id FROM "RekeningBelanja" WHERE "subKegiatanId" = ${subKegiatanId} FOR UPDATE`;
            const rekening = await tx.rekeningBelanja.findMany({
                where: { subKegiatanId, subKegiatan: lingkupSubKegiatan(session) },
                select: { id: true, kode: true, pagu: true },
            });
            if (rekening.length !== data.length || data.some((d) => !rekening.some((r) => r.id === d.rekeningId))) {
                return { error: "Rincian DPA sudah berubah. Muat ulang halaman." };
            }
            for (const d of data) {
                const r = rekening.find((x) => x.id === d.rekeningId)!;
                if (jumlahkan(d.bulan) > Number(r.pagu)) return { error: `Rencana rekening ${r.kode} melebihi pagunya (Rp ${Number(r.pagu).toLocaleString("id-ID")}).` };
            }

            await tx.rencanaKas.deleteMany({ where: { rekeningId: { in: data.map((d) => d.rekeningId) } } });
            await tx.rencanaKas.createMany({
                data: data.flatMap((d) => d.bulan.map((jumlah, i) => ({ rekeningId: d.rekeningId, bulan: i + 1, jumlah })).filter((b) => b.jumlah > 0)),
            });
            revalidatePath("/dashboard/rencana-kas");
            return {};
        }, { timeout: 15000, maxWait: 10000 });
    } catch (error) {
        console.error("SIMPAN_RENCANA_KAS_ERROR:", error);
        return { error: "Gagal menyimpan rencana kas. Coba lagi." };
    }
}
