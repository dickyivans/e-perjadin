import { tolakAkses } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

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
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const body = await req.json();
        const { nama, alamat, kodepos, telp, faks, website, email } = body;

        if (!nama) return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });

        const newItem = await prisma.perangkatDaerah.create({
            data: {
                nama,
                alamat,
                kodepos,
                telp,
                faks,
                website,
                email
            }
        });
        return NextResponse.json(newItem);
    } catch (error) {
        return NextResponse.json({ error: "Gagal menambah data (Nama mungkin sudah ada)" }, { status: 500 });
    }
}