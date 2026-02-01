import { prisma } from "@/lib/prisma";
import { compare } from "bcryptjs";
import { SignJWT } from "jose";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const JWT_SECRET = new TextEncoder().encode(process.env.BETTER_AUTH_SECRET || "rahasia_super_aman_123");
const TURNSTILE_SECRET_KEY = process.env.TURNSTILE_SECRET_KEY || "0x4AAAAAACV4kHQ6UaGJiefroqHlXlLPIAw";
const MAX_ATTEMPTS = 3;
const LOCK_TIME_MINUTES = 15;

export async function POST(req: Request) {
    const startTime = Date.now();

    try {
        const { nip, password, token } = await req.json();

        // 1 & 2. PARALLEL: Turnstile + Database Lookup
        console.time('parallel-verify-and-lookup');
        const [verificationData, pegawai] = await Promise.all([
            // Turnstile verification
            fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: `secret=${TURNSTILE_SECRET_KEY}&response=${token}`,
            }).then(res => res.json()),

            // Database lookup
            prisma.pegawai.findUnique({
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
                cacheStrategy: {
                    ttl: 60,
                    swr: 120,
                },
            })
        ]);
        console.timeEnd('parallel-verify-and-lookup');

        // Check turnstile result
        if (!verificationData.success) {
            return NextResponse.json({ message: "Verifikasi keamanan gagal." }, { status: 403 });
        }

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
        console.time('bcrypt-compare');
        const isMatch = await compare(password, pegawai.password);
        console.timeEnd('bcrypt-compare');

        if (!isMatch) {
            const newAttempts = pegawai.loginAttempts + 1;
            let lockUntil = null;
            if (newAttempts >= MAX_ATTEMPTS) lockUntil = new Date(Date.now() + LOCK_TIME_MINUTES * 60 * 1000);

            // Non-blocking update
            prisma.pegawai.update({
                where: { nip },
                data: { loginAttempts: newAttempts, lockUntil }
            }).catch(err => console.error('Update failed attempts error:', err));

            return NextResponse.json({
                message: lockUntil ? `Akun terkunci 15 menit.` : `NIP atau Password salah. Sisa percobaan: ${MAX_ATTEMPTS - newAttempts}`
            }, { status: 401 });
        }

        // 5. Success - Parallel JWT + DB update
        console.time('jwt-and-db-update');
        const [jwtToken] = await Promise.all([
            new SignJWT({
                nip: pegawai.nip,
                role: pegawai.role,
                perangkatDaerahId: pegawai.perangkatDaerahId,
                bidangId: pegawai.bidangId,
            })
                .setProtectedHeader({ alg: "HS256" })
                .setExpirationTime("24h")
                .sign(JWT_SECRET),

            prisma.pegawai.update({
                where: { nip },
                data: { loginAttempts: 0, lockUntil: null }
            })
        ]);
        console.timeEnd('jwt-and-db-update');

        const cookieStore = await cookies();

        cookieStore.set("auth_token", jwtToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24,
        });

        cookieStore.set("user_role", pegawai.role, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24,
        });

        const totalTime = Date.now() - startTime;
        console.log(`✅ Total login time: ${totalTime}ms`);

        return NextResponse.json({ message: "Login Berhasil", role: pegawai.role });
    } catch (error) {
        console.error('❌ Login error:', error);
        return NextResponse.json({ message: "Server error" }, { status: 500 });
    }
}