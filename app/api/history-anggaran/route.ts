import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, lingkupSubKegiatan } from "@/lib/auth";
import { Prisma } from "@prisma/client";
import { bidangSesi } from "@/app/dashboard/belanja/data";


export async function GET(request: Request) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: "Sesi habis, silakan login kembali" }, { status: 401 });
        }

        const subKegiatanWhere = lingkupSubKegiatan(session);

        const { searchParams } = new URL(request.url);
        const daftarBidang = await bidangSesi(session);
        // Tanpa ?bidang= berarti bidang pegawai yang masuk, bila punya
        const diminta = searchParams.get("bidang") ?? session.bidangId?.toString();
        const bidangId = daftarBidang.find((b) => b.id.toString() === diminta)?.id;
        const subKegiatanId = searchParams.get("subKegiatanId");
        const startDate = searchParams.get("startDate");
        const endDate = searchParams.get("endDate");

        // 1. Definisikan whereClause untuk LogAnggaran menggunakan tipe Prisma.LogAnggaranWhereInput
        const whereClause: Prisma.LogAnggaranWhereInput = { subKegiatan: { AND: [subKegiatanWhere, { bidangId }] } };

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

        // 3. Eksekusi Query
        const [logs, listSubKegiatan] = await Promise.all([
            prisma.logAnggaran.findMany({
                where: whereClause,
                include: {
                    subKegiatan: {
                        select: { nama: true, kodeKegiatan: true, tahun: true }
                    },
                    pengajuan: {
                        select: { noSuratTugas: true, uraianKegiatan: true }
                    }
                },
                orderBy: { createdAt: 'desc' },
                take: 500 // shortcut: 500 log terbaru, ganti ke pagination bila riwayat lebih panjang
            }),
            prisma.subKegiatan.findMany({
                where: { AND: [subKegiatanWhere, { bidangId }] },
                select: { id: true, nama: true, kodeKegiatan: true, tahun: true },
                orderBy: [{ tahun: 'desc' }, { nama: 'asc' }]
            })
        ]);

        return NextResponse.json({ logs, listSubKegiatan, bidang: bidangId?.toString() ?? "semua", listBidang: daftarBidang.map((b) => ({ id: b.id.toString(), nama: b.nama, ket: b.perangkatDaerah.nama })) });
    } catch (error: unknown) {
        // Mengganti error: any menjadi unknown untuk best practice TS
        const message = error instanceof Error ? error.message : "Gagal mengambil data riwayat";
        console.error("❌ History API Error:", message);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}