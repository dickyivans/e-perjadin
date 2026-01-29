import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * UPDATE SUB KEGIATAN
 */
export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const targetId = parseInt(id);
        const { nama, bidangId } = await req.json();

        if (isNaN(targetId)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        // Cek apakah sub kegiatan dengan nama yang sama sudah ada di bidang yang sama
        const existingSub = await prisma.subKegiatan.findFirst({
            where: {
                nama: { equals: nama, mode: 'insensitive' },
                bidangId: parseInt(bidangId),
                NOT: { id: targetId }
            }
        });

        if (existingSub) {
            return NextResponse.json(
                { error: "Nama Sub Kegiatan sudah ada di bidang ini" },
                { status: 400 }
            );
        }

        const updated = await prisma.subKegiatan.update({
            where: { id: targetId },
            data: {
                nama: nama,
                bidangId: parseInt(bidangId)
            }
        });

        return NextResponse.json(updated);
    } catch (error: any) {
        console.error("PATCH_SUB_KEGIATAN_ERROR:", error);
        return NextResponse.json(
            { error: "Gagal memperbarui data" },
            { status: 500 }
        );
    }
}

/**
 * DELETE SUB KEGIATAN
 */
export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const targetId = parseInt(id);

        // Opsional: Cek relasi sebelum hapus (misal jika ada relasi ke tabel Transaksi/Realisasi)
        // const isUsed = await prisma.realisasi.findFirst({ where: { subKegiatanId: targetId } });
        // if (isUsed) return NextResponse.json({ error: "Data sedang digunakan dalam transaksi" }, { status: 400 });

        await prisma.subKegiatan.delete({
            where: { id: targetId }
        });

        return NextResponse.json({ message: "Sub Kegiatan berhasil dihapus" });
    } catch (error: any) {
        console.error("DELETE_SUB_KEGIATAN_ERROR:", error);
        return NextResponse.json(
            { error: "Gagal menghapus data. Pastikan data tidak terikat dengan tabel lain." },
            { status: 500 }
        );
    }
}