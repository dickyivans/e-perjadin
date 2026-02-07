import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
    try {
        const data = await prisma.bidang.findMany({
            orderBy: { nama: 'asc' },
            include: {
                perangkatDaerah: { select: { id: true, nama: true } },
                _count: { select: { pegawai: true, subKegiatan: true } }
            }
        });
        return NextResponse.json(data);
    } catch (error) {
        return NextResponse.json({ error: "Gagal mengambil data bidang" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const { nama, perangkatDaerahId, kodeSurat } = await req.json();
        const newItem = await prisma.bidang.create({
            data: {
                nama: nama,
                kodeSurat: kodeSurat, // Tambahkan ini
                perangkatDaerahId: parseInt(perangkatDaerahId)
            }
        });
        return NextResponse.json(newItem);
    } catch (error) {
        return NextResponse.json({ error: "Gagal menambah bidang." }, { status: 500 });
    }
}