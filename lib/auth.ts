// lib/auth.ts
import { cache } from "react";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/jwt";

export const ROLE_PENYETUJU = ["SUPERADMIN", "ADMIN_DINAS", "ADMIN_BIDANG"];

// cache(): layout, page, dan action dalam satu request berbagi satu query
export const getSession = cache(async () => {
    const payload = await verifyToken((await cookies()).get("auth_token")?.value);
    if (!payload) return null;

    // Ambil data detail pegawai dari DB agar mendapatkan ID Bidang & Dinas terbaru
    return prisma.pegawai.findUnique({
        where: { nip: payload.nip },
        select: {
            nip: true,
            nama: true,
            jabatan: true,
            pangkatGol: true,
            role: true,
            bidangId: true,
            perangkatDaerahId: true,
            perangkatDaerah: { select: { nama: true } },
        },
    });
});

/** Sub kegiatan yang boleh dilihat: SUPERADMIN semua, ADMIN_DINAS satu dinas, lainnya bidangnya sendiri. */
export function lingkupSubKegiatan(session: { role: string; perangkatDaerahId: number; bidangId: number | null }): Prisma.SubKegiatanWhereInput {
    if (session.role === "SUPERADMIN") return {};
    if (session.role === "ADMIN_DINAS") return { bidang: { perangkatDaerahId: session.perangkatDaerahId } };
    return { bidangId: session.bidangId ?? 0 };
}

/** Penjaga API route: mengembalikan respons 401/403 bila ditolak, null bila boleh lanjut. */
export async function tolakAkses(roles?: string[]) {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Sesi habis, silakan login kembali" }, { status: 401 });
    if (roles && !roles.includes(session.role)) return NextResponse.json({ error: "Anda tidak punya akses" }, { status: 403 });
    return null;
}
