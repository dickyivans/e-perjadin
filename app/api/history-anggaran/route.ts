import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { Prisma } from "@prisma/client";

const JWT_SECRET = new TextEncoder().encode(process.env.BETTER_AUTH_SECRET || "rahasia_super_aman_123");

export async function GET(request: Request) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("auth_token")?.value;

        if (!token) {
            return NextResponse.json({ error: "Sesi habis, silakan login kembali" }, { status: 401 });
        }

        let payload;
        try {
            const verified = await jwtVerify(token, JWT_SECRET);
            payload = verified.payload;
        } catch (err) {
            return NextResponse.json({ error: "Token tidak valid" }, { status: 401 });
        }

        const bidangId = payload.bidangId ? Number(payload.bidangId) : undefined;
        const role = payload.role as string;

        const { searchParams } = new URL(request.url);
        const subKegiatanId = searchParams.get("subKegiatanId");
        const startDate = searchParams.get("startDate");
        const endDate = searchParams.get("endDate");

        // 1. Definisikan whereClause untuk LogAnggaran menggunakan tipe Prisma.LogAnggaranWhereInput
        const whereClause: Prisma.LogAnggaranWhereInput = {};

        // Filter berdasarkan Bidang (Role Check)
        if (role !== "ADMIN" && bidangId !== undefined) {
            whereClause.subKegiatan = {
                bidangId: bidangId
            };
        }

        // Filter Sub Kegiatan
        if (subKegiatanId) {
            whereClause.subKegiatanId = Number(subKegiatanId);
        }

        // Filter Rentang Tanggal
        if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);

            whereClause.createdAt = {
                gte: start,
                lte: end
            };
        }

        // 2. Buat whereClause spesifik untuk SubKegiatan dropdown tanpa any
        const subKegiatanWhere: Prisma.SubKegiatanWhereInput =
            (role !== "ADMIN" && bidangId !== undefined)
                ? { bidangId: bidangId }
                : {};

        // 3. Eksekusi Query
        const [logs, listSubKegiatan] = await Promise.all([
            prisma.logAnggaran.findMany({
                where: whereClause,
                include: {
                    subKegiatan: {
                        select: { nama: true, kodeKegiatan: true }
                    },
                    pengajuan: {
                        select: { noSuratTugas: true, uraianKegiatan: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.subKegiatan.findMany({
                where: subKegiatanWhere,
                select: { id: true, nama: true, kodeKegiatan: true }
            })
        ]);

        return NextResponse.json({ logs, listSubKegiatan });
    } catch (error: unknown) {
        // Mengganti error: any menjadi unknown untuk best practice TS
        const message = error instanceof Error ? error.message : "Gagal mengambil data riwayat";
        console.error("❌ History API Error:", message);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}