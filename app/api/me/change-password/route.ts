import { jwtSecret } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hash, compare } from "bcryptjs";


export async function PUT(req: Request) {
    try {
        const { oldPassword, newPassword } = await req.json();
        const cookieStore = await cookies();
        const token = cookieStore.get("auth_token")?.value;

        if (!token) return NextResponse.json({ message: "Sesi habis" }, { status: 401 });

        // 1. Dapatkan NIP dari Token
        const { payload } = await jwtVerify(token, jwtSecret());
        const nip = payload.nip as string;

        // 2. Cari Pegawai
        const pegawai = await prisma.pegawai.findUnique({ where: { nip }, select: { password: true } });
        if (!pegawai) return NextResponse.json({ message: "User tidak ditemukan" }, { status: 404 });

        // 3. Validasi Password Lama
        const isMatch = await compare(oldPassword, pegawai.password);
        if (!isMatch) {
            return NextResponse.json({ message: "Password lama salah" }, { status: 400 });
        }

        // 4. Hash Password Baru & Simpan
        const hashedNewPassword = await hash(newPassword, 10);
        await prisma.pegawai.update({
            where: { nip },
            data: { password: hashedNewPassword }
        });

        return NextResponse.json({ message: "Password berhasil diperbarui" });
    } catch (error) {
        return NextResponse.json({ message: "Terjadi kesalahan server" }, { status: 500 });
    }
}