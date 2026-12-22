"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export interface KirimanImpor {
    ubah: { nipSikat: string; nip?: string; nama?: string; pangkatGol?: string; jabatan?: string }[];
    baru: { nip: string; nama: string; pangkatGol: string; jabatan: string; bidangId: number | null }[];
    jabatan: { nama: string; jenis: string; eselon: string | null }[];
}

const nipSah = (s: unknown) => typeof s === "string" && /^\d{18}$/.test(s);
const teksSah = (s: unknown) => typeof s === "string" && s.trim() !== "" && s.length <= 200;
const bolehKosong = (s: unknown, sah: (s: unknown) => boolean) => s === undefined || sah(s);

export async function simpanImpor(input: KirimanImpor): Promise<{ error?: string }> {
    const session = await getSession();
    if (session?.role !== "SUPERADMIN") return { error: "Hanya Superadmin yang bisa mengimpor pegawai." };
    const { ubah, baru, jabatan } = input ?? {};
    if (![ubah, baru, jabatan].every((d) => Array.isArray(d) && d.length <= 1000)) return { error: "Data impor tidak valid." };
    if (!ubah.every((u) => teksSah(u.nipSikat) && bolehKosong(u.nip, nipSah) && [u.nama, u.pangkatGol, u.jabatan].every((s) => bolehKosong(s, teksSah)))
        || !baru.every((b) => nipSah(b.nip) && [b.nama, b.pangkatGol, b.jabatan].every(teksSah))
        || !jabatan.every((j) => teksSah(j.nama) && teksSah(j.jenis) && (j.eselon === null || teksSah(j.eselon)))) return { error: "Data impor tidak valid." };

    const perangkatDaerahId = session.perangkatDaerahId;
    try {
        const bidang = new Set((await prisma.bidang.findMany({ where: { perangkatDaerahId }, select: { id: true } })).map((b) => b.id));
        if (baru.some((b) => b.bidangId !== null && !bidang.has(b.bidangId))) return { error: "Pilih bidang dari dinas ini." };

        // Kata sandi acak yang tidak diketahui siapa pun: akun baru belum bisa masuk sampai Superadmin mengaturnya
        const password = baru.length ? await bcrypt.hash(randomUUID(), 10) : "";
        const langkah: Prisma.PrismaPromise<unknown>[] = [
            ...jabatan.map(({ nama, jenis, eselon }) => prisma.jabatan.upsert({ where: { nama }, create: { nama, jenis, eselon }, update: { jenis, eselon } })),
            ...ubah.map(({ nipSikat, nip, nama, pangkatGol, jabatan }) => prisma.pegawai.update({ where: { nip: nipSikat, perangkatDaerahId }, data: { nip, nama, pangkatGol, jabatan }, select: { nip: true } })),
            // NIP di data persiapan pengadaan tersimpan sebagai JSON, jadi tidak ikut berubah lewat relasi
            ...ubah.filter((u) => u.nip).flatMap((u) => ["pptkNip", "paNip"].map((k) =>
                prisma.$executeRaw`UPDATE "Pengadaan" SET "persiapan" = jsonb_set("persiapan", ARRAY[${k}]::text[], to_jsonb(${u.nip}::text)) WHERE "persiapan"->>${k} = ${u.nipSikat}`)),
            ...(baru.length ? [prisma.pegawai.createMany({ data: baru.map(({ nip, nama, pangkatGol, jabatan, bidangId }) => ({ nip, nama, pangkatGol, jabatan, bidangId, perangkatDaerahId, password })) })] : []),
        ];
        await prisma.$transaction(langkah);
        revalidatePath("/dashboard", "layout");
        return {};
    } catch (error) {
        const kode = (error as { code?: string }).code;
        if (kode === "P2002") return { error: "Ada NIP yang sudah terdaftar, mungkin di dinas lain. Tidak ada yang disimpan." };
        if (kode === "P2025") return { error: "Data pegawai sudah berubah. Muat ulang halaman, lalu pilih berkasnya lagi." };
        console.error("IMPOR_PEGAWAI_ERROR:", error);
        return { error: "Gagal menyimpan. Tidak ada data yang berubah. Coba lagi." };
    }
}
