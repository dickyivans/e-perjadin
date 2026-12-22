import { tolakAkses } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tahunValid } from "@/lib/anggaran";

export async function GET() {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const data = await prisma.subKegiatan.findMany({
            orderBy: { nama: 'asc' },
            include: {
                _count: { select: { rekening: true } },
                bidang: {
                    include: { perangkatDaerah: { select: { id: true, nama: true } } }
                }
            }
        });
        return NextResponse.json(data);
    } catch (error) {
        return NextResponse.json({ error: "Gagal mengambil data sub kegiatan" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const body = await req.json();
        const { nama, bidangId, kodeKegiatan, paguAnggaran, tahun } = body;

        // Validasi input
        if (!nama || !bidangId || !kodeKegiatan) {
            return NextResponse.json({ error: "Nama, Bidang, dan Kode wajib diisi" }, { status: 400 });
        }
        if (!tahunValid(tahun)) return NextResponse.json({ error: "Tahun anggaran tidak valid" }, { status: 400 });

        const newItem = await prisma.subKegiatan.create({
            data: {
                nama: nama,
                kodeKegiatan: kodeKegiatan,
                tahun: Number(tahun),
                paguAnggaran: parseFloat(paguAnggaran) || 0,
                paguTerpakai: 0,
                bidangId: parseInt(bidangId)
            }
        });
        return NextResponse.json(newItem);
    } catch (error: unknown) {
        console.error("POST_SUB_KEGIATAN_ERROR:", error);
        const err = error as { code?: string };
        if (err.code === 'P2002') {
            return NextResponse.json({ error: "Kode Kegiatan sudah terdaftar di tahun anggaran ini!" }, { status: 400 });
        }
        return NextResponse.json({ error: "Gagal menambah data" }, { status: 500 });
    }
}