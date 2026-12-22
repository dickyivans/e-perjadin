import { prisma } from "@/lib/prisma";

/** Pegawai.jabatan menunjuk ke tabel Jabatan, jadi namanya harus ada dulu sebelum pegawai disimpan. */
export async function pastikanJabatan(nama: string) {
    await prisma.jabatan.upsert({ where: { nama }, create: { nama }, update: {} });
}
