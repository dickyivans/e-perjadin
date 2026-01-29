import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // Pastikan file ini ada di folder lib Anda

export async function GET() {
    try {
        const data = await prisma.perangkatDaerah.findMany({
            orderBy: { nama: 'asc' },
            include: {
                _count: {
                    select: { bidang: true, pegawai: true }
                }
            }
        });
        return NextResponse.json(data);
    } catch (error) {
        return NextResponse.json({ error: "Gagal mengambil data" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const { nama } = await req.json();
        if (!nama) return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });

        const newItem = await prisma.perangkatDaerah.create({
            data: { nama }
        });
        return NextResponse.json(newItem);
    } catch (error) {
        return NextResponse.json({ error: "Gagal menambah data (Nama mungkin sudah ada)" }, { status: 500 });
    }
}