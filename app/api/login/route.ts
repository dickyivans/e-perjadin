import { jwtSecret } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";
import { compare } from "bcryptjs";
import { SignJWT } from "jose";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const MAX_ATTEMPTS = 3;
const LOCK_TIME_MINUTES = 15;

export async function POST(req: Request) {
    try {
        const { nip, password } = await req.json();

        const pegawai = await prisma.pegawai.findUnique({
            where: { nip },
            select: {
                nip: true,
                nama: true,
                role: true,
                password: true,
                loginAttempts: true,
                lockUntil: true,
                perangkatDaerahId: true,
                bidangId: true,
            },
        });

        // Check user exists
        if (!pegawai) {
            return NextResponse.json({ message: "NIP atau Password salah" }, { status: 401 });
        }

        // 3. Lockout Check
        if (pegawai.lockUntil && pegawai.lockUntil > new Date()) {
            const remainingTime = Math.ceil((pegawai.lockUntil.getTime() - Date.now()) / 1000 / 60);
            return NextResponse.json({ message: `Akun terkunci. Coba lagi dalam ${remainingTime} menit.` }, { status: 403 });
        }

        // 4. Password Verification
        const isMatch = await compare(password, pegawai.password);

        if (!isMatch) {
            const newAttempts = pegawai.loginAttempts + 1;
            let lockUntil = null;
            if (newAttempts >= MAX_ATTEMPTS) lockUntil = new Date(Date.now() + LOCK_TIME_MINUTES * 60 * 1000);

            await prisma.pegawai.update({
                where: { nip },
                data: { loginAttempts: newAttempts, lockUntil }
            }).catch(err => console.error('Update failed attempts error:', err));

            return NextResponse.json({
                message: lockUntil ? `Akun terkunci 15 menit.` : `NIP atau Password salah. Sisa percobaan: ${MAX_ATTEMPTS - newAttempts}`
            }, { status: 401 });
        }

        // 5. Success - Parallel JWT + DB update
        const [jwtToken] = await Promise.all([
            new SignJWT({
                nip: pegawai.nip,
                role: pegawai.role,
                perangkatDaerahId: pegawai.perangkatDaerahId,
                bidangId: pegawai.bidangId,
            })
                .setProtectedHeader({ alg: "HS256" })
                .setExpirationTime("24h")
                .sign(jwtSecret()),

            prisma.pegawai.update({
                where: { nip },
                data: { loginAttempts: 0, lockUntil: null }
            })
        ]);

        const cookieStore = await cookies();

        cookieStore.set("auth_token", jwtToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24,
        });


        return NextResponse.json({ message: "Login Berhasil", role: pegawai.role });
    } catch (error) {
        console.error('❌ Login error:', error);
        return NextResponse.json({ message: "Server error" }, { status: 500 });
    }
}