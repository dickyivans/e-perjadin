"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { periksaLaporan, type LaporanDinas } from "@/lib/laporanDinas";
import { prisma } from "@/lib/prisma";
import { bolehTulis, STATUS_BISA_LAPORAN } from "./data";

export async function simpanLaporanDinas(id: string, input: LaporanDinas): Promise<{ error?: string }> {
    const session = await getSession();
    if (!session) return { error: "Sesi berakhir, silakan login ulang." };
    if (typeof id !== "string") return { error: "Perjalanan tidak valid." };
    const { data, error } = periksaLaporan(input);
    if (!data) return { error };

    const perjalanan = await prisma.pengajuan.findUnique({ where: { id }, select: { status: true, pegawai: { select: { pegawaiNip: true } } } });
    if (!perjalanan || !STATUS_BISA_LAPORAN.includes(perjalanan.status)) return { error: "Laporan hanya bisa dibuat untuk perjalanan yang aktif." };
    if (!bolehTulis(session, perjalanan.pegawai)) return { error: "Hanya pelaksana perjalanan ini dan admin yang bisa mengisi laporan." };

    await prisma.pengajuan.update({ where: { id }, data: { laporan: data as unknown as Prisma.InputJsonValue } });
    revalidatePath(`/dashboard/pengajuan/${id}`);
    return {};
}
