"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isoValid, jabatanValid } from "@/lib/pejabat";

type Hasil = { error?: string };
const DITOLAK = "Hanya Superadmin yang bisa mengubah masa jabatan.";

export async function tambahMasaJabatan(input: { dinasId: number; jabatan: string; nip: string; mulai: string }): Promise<Hasil> {
    if ((await getSession())?.role !== "SUPERADMIN") return { error: DITOLAK };
    const { jabatan, mulai } = input ?? {};
    const dinasId = Number(input?.dinasId), nip = String(input?.nip ?? "");
    if (!Number.isInteger(dinasId) || !jabatanValid(jabatan)) return { error: "Jabatan tidak valid." };
    if (!isoValid(mulai)) return { error: "Tanggal mulai tidak valid." };
    try {
        if (!(await prisma.pegawai.findFirst({ where: { nip, perangkatDaerahId: dinasId }, select: { nip: true } }))) return { error: "Pilih pegawai dari dinas ini." };
        await prisma.masaJabatan.create({ data: { perangkatDaerahId: dinasId, jabatan, nip, mulai: new Date(mulai) } });
        revalidatePath("/dashboard", "layout");
        return {};
    } catch (error) {
        if ((error as { code?: string }).code === "P2002") return { error: "Sudah ada pejabat yang mulai pada tanggal itu. Hapus dulu catatannya." };
        console.error("TAMBAH_MASA_JABATAN_ERROR:", error);
        return { error: "Gagal menyimpan. Coba lagi." };
    }
}

export async function hapusMasaJabatan(id: number): Promise<Hasil> {
    if ((await getSession())?.role !== "SUPERADMIN") return { error: DITOLAK };
    try {
        await prisma.masaJabatan.deleteMany({ where: { id: Number(id) } });
        revalidatePath("/dashboard", "layout");
        return {};
    } catch (error) {
        console.error("HAPUS_MASA_JABATAN_ERROR:", error);
        return { error: "Gagal menghapus. Coba lagi." };
    }
}
