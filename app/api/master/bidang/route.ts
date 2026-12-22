import { tolakAkses } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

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
        console.error("GET Bidang Error:", error);
        return NextResponse.json({ error: "Gagal mengambil data bidang" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const body = await req.json();
        const { nama, perangkatDaerahId, kodeSurat } = body;

        // Validasi input
        if (!nama || !perangkatDaerahId) {
            return NextResponse.json({ error: "Nama dan Perangkat Daerah wajib diisi" }, { status: 400 });
        }

        const newItem = await prisma.bidang.create({
            data: {
                nama: nama,
                kodeSurat: kodeSurat || null, // Pastikan jika kosong dikirim sebagai null
                perangkatDaerahId: parseInt(perangkatDaerahId)
            },
            include: {
                perangkatDaerah: { select: { id: true, nama: true } },
                _count: { select: { pegawai: true, subKegiatan: true } }
            }
        });

        return NextResponse.json(newItem);
    } catch (error: any) {
        console.error("POST Bidang Error Detail:", error);

        // Jika error karena ID duplikat (Unique Constraint)
        if (error.code === 'P2002') {
            return NextResponse.json(
                { error: "Gagal menambah data. Terjadi konflik ID atau data unik sudah ada." },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { error: "Gagal menambah bidang.", details: error.message },
            { status: 500 }
        );
    }
}