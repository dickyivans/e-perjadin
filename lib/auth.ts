// lib/auth.ts
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const JWT_SECRET = new TextEncoder().encode(process.env.BETTER_AUTH_SECRET || "rahasia_super_aman_123");

export async function getSession() {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) return null;

    try {
        const { payload } = await jwtVerify(token, JWT_SECRET);

        // Ambil data detail pegawai dari DB agar mendapatkan ID Bidang & Dinas terbaru
        const user = await prisma.pegawai.findUnique({
            where: { nip: payload.nip as string },
            select: {
                nip: true,
                role: true,
                bidangId: true,
                perangkatDaerahId: true
            }
        });

        if (!user) return null;

        return user;
    } catch (error) {
        return null;
    }
}