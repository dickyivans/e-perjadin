import { prisma } from "@/lib/prisma";
import { hash, compare } from "bcryptjs";
import { SignJWT } from "jose";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const JWT_SECRET = new TextEncoder().encode(process.env.BETTER_AUTH_SECRET || "rahasia_super_aman_123");

export async function POST(req: Request) {
    try {
        const { nip, password } = await req.json();

        // 1. Cari Pegawai berdasarkan NIP
        const pegawai = await prisma.pegawai.findUnique({ where: { nip } });

        if (!pegawai) {
            return NextResponse.json({ message: "NIP atau Password salah" }, { status: 401 });
        }

        // 2. Cek Password
        const isMatch = await compare(password, pegawai.password);
        if (!isMatch) {
            return NextResponse.json({ message: "NIP atau Password salah" }, { status: 401 });
        }

        // 3. Buat Token JWT (Session)
        const token = await new SignJWT({ nip: pegawai.nip, role: pegawai.role })
            .setProtectedHeader({ alg: "HS256" })
            .setExpirationTime("24h")
            .sign(JWT_SECRET);

        // 4. Simpan di Cookie
        const cookieStore = await cookies();
        cookieStore.set("auth_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24, // 24 jam
        });

        return NextResponse.json({ message: "Login Berhasil" });
    } catch (error) {
        return NextResponse.json({ message: "Terjadi kesalahan server" }, { status: 500 });
    }
}