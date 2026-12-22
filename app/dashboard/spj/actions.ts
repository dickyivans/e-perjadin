"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession, lingkupSubKegiatan, ROLE_PENYETUJU } from "@/lib/auth";
import { urlUnggahanValid } from "@/lib/belanja";
import type { JenisSpj } from "@/lib/spj";

/** Simpan status satu berkas SPJ. perubahan null = hapus catatannya (kembali ke "belum ada"). */
export async function ubahBerkas(jenis: JenisSpj, id: string, nama: string, perubahan: { url?: string; tidakPerlu?: boolean } | null): Promise<{ error?: string }> {
    const session = await getSession();
    if (!session || !ROLE_PENYETUJU.includes(session.role)) return { error: "Anda tidak punya akses untuk mengubah berkas SPJ." };
    if (typeof id !== "string" || !["belanja", "perjadin", "pengadaan"].includes(jenis)) return { error: "Data berkas tidak valid." };
    const namaRapi = String(nama ?? "").trim();
    if (!namaRapi || namaRapi.length > 100) return { error: "Nama berkas wajib diisi, maksimal 100 huruf." };
    const url = perubahan?.url ? String(perubahan.url) : null;
    if (url && !urlUnggahanValid(url)) return { error: "Berkas tidak valid." };

    try {
        const boleh = lingkupSubKegiatan(session);
        const ada = jenis === "belanja"
            ? await prisma.belanja.findFirst({ where: { id, rekening: { subKegiatan: boleh } }, select: { id: true } })
            : jenis === "pengadaan" ? await prisma.pengadaan.findFirst({ where: { id, rekening: { subKegiatan: boleh } }, select: { id: true } })
            : await prisma.pengajuan.findFirst({ where: { id, status: "PENCAIRAN", subKegiatan: boleh }, select: { id: true } });
        if (!ada) return { error: "Data tidak ditemukan. Mungkin sudah dihapus." };

        const induk = jenis === "belanja" ? { belanjaId: id } : jenis === "pengadaan" ? { pengadaanId: id } : { pengajuanId: id };
        if (!perubahan) {
            await prisma.berkasSpj.deleteMany({ where: { ...induk, nama: namaRapi } });
        } else {
            const data = { url, tidakPerlu: !url && perubahan.tidakPerlu === true };
            await prisma.berkasSpj.upsert({
                where: jenis === "belanja" ? { belanjaId_nama: { belanjaId: id, nama: namaRapi } }
                    : jenis === "pengadaan" ? { pengadaanId_nama: { pengadaanId: id, nama: namaRapi } } : { pengajuanId_nama: { pengajuanId: id, nama: namaRapi } },
                create: { ...induk, nama: namaRapi, ...data },
                update: data,
            });
        }
        revalidatePath(jenis === "pengadaan" ? "/dashboard/pengadaan" : "/dashboard/spj", "layout");
        return {};
    } catch (error) {
        console.error("UBAH_BERKAS_SPJ_ERROR:", error);
        return { error: "Gagal menyimpan berkas. Coba lagi." };
    }
}
