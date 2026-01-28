import { prisma } from "@/lib/prisma";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const JWT_SECRET = new TextEncoder().encode(process.env.BETTER_AUTH_SECRET || "rahasia_super_aman_123");

export async function GET() {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("auth_token")?.value;
        if (!token) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

        const { payload } = await jwtVerify(token, JWT_SECRET);
        const nipToken = payload.nip as string;

        const pegawai = await prisma.pegawai.findUnique({
            where: { nip: nipToken },
            select: {
                nip: true,
                nama: true,
                jabatan: true,
                pangkatGol: true,
                role: true,
                perangkatDaerah: {
                    select: { nama: true }
                }
            }
        });

        if (!pegawai) return NextResponse.json({ message: "User not found" }, { status: 404 });

        return NextResponse.json(pegawai);
    } catch (error) {
        return NextResponse.json({ message: "Invalid session" }, { status: 401 });
    }
}