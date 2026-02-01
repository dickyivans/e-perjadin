import { prisma } from "@/lib/prisma";
import { compare } from "bcryptjs";
import { SignJWT } from "jose";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const JWT_SECRET = new TextEncoder().encode(process.env.BETTER_AUTH_SECRET || "rahasia_super_aman_123");
const TURNSTILE_SECRET_KEY = "0x4AAAAAACV4kHQ6UaGJiefroqHlXlLPIAw";
const MAX_ATTEMPTS = 3;
const LOCK_TIME_MINUTES = 15;

export async function POST(req: Request) {
    try {
        const { nip, password, token } = await req.json();

        // 1. Turnstile Verification
        const verifyResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: `secret=${TURNSTILE_SECRET_KEY}&response=${token}`,
        });
        const verificationData = await verifyResponse.json();
        if (!verificationData.success) {
            return NextResponse.json({ message: "Verifikasi keamanan gagal." }, { status: 403 });
        }

        // 2. Database Lookup
        const pegawai = await prisma.pegawai.findUnique({ where: { nip } });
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
            });

            return NextResponse.json({
                message: lockUntil ? `Akun terkunci 15 menit.` : `NIP atau Password salah. Sisa percobaan: ${MAX_ATTEMPTS - newAttempts}`
            }, { status: 401 });
        }

        // 5. Success - Issue JWT & Cookies
        await prisma.pegawai.update({
            where: { nip },
            data: { loginAttempts: 0, lockUntil: null }
        });

        const jwtToken = await new SignJWT({ nip: pegawai.nip, role: pegawai.role })
            .setProtectedHeader({ alg: "HS256" })
            .setExpirationTime("24h")
            .sign(JWT_SECRET);

        const cookieStore = await cookies();

        // Simpan Auth Token
        cookieStore.set("auth_token", jwtToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24,
        });

        // Simpan Role untuk Middleware
        cookieStore.set("user_role", pegawai.role, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24,
        });

        return NextResponse.json({ message: "Login Berhasil", role: pegawai.role });
    } catch (error) {
        return NextResponse.json({ message: "Server error" }, { status: 500 });
    }
}