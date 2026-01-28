import { prisma } from "@/lib/prisma";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// Pastikan secret key sama dengan yang digunakan saat login
const JWT_SECRET = new TextEncoder().encode(
    process.env.BETTER_AUTH_SECRET || "rahasia_super_aman_123"
);

export async function GET() {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("auth_token")?.value;

        // 1. Validasi keberadaan token
        if (!token) {
            return NextResponse.json(
                { message: "Not authenticated" },
                { status: 401 }
            );
        }

        // 2. Verifikasi keaslian Token JWT
        const { payload } = await jwtVerify(token, JWT_SECRET);
        const nipToken = payload.nip as string;

        // 3. Ambil data pegawai dari database berdasarkan NIP dari token
        // Kita menyertakan nip: true agar state userData di frontend terisi lengkap
        const pegawai = await prisma.pegawai.findUnique({
            where: { nip: nipToken },
            select: {
                nip: true,
                nama: true,
                jabatan: true,
                pangkatGol: true,
                // Perangkat daerah dihapus sesuai permintaan
            }
        });

        // 4. Jika data tidak ditemukan di database
        if (!pegawai) {
            return NextResponse.json(
                { message: "User not found" },
                { status: 404 }
            );
        }

        // 5. Kembalikan data pegawai ke frontend
        return NextResponse.json(pegawai);

    } catch (error) {
        console.error("Auth Error:", error);
        return NextResponse.json(
            { message: "Invalid session or token expired" },
            { status: 401 }
        );
    }
}