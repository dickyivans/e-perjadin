import { tolakAkses } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * UPDATE SUB KEGIATAN
 */
export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const { id } = await params;
        const targetId = parseInt(id);

        // Tambahkan kodeKegiatan dan paguAnggaran di sini
        const { nama, bidangId, kodeKegiatan, paguAnggaran } = await req.json();

        if (isNaN(targetId)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        // Cek apakah sub kegiatan dengan kode yang sama sudah ada (opsional tapi disarankan)
        const existingSub = await prisma.subKegiatan.findFirst({
            where: {
                OR: [
                    { nama: { equals: nama, mode: 'insensitive' }, bidangId: parseInt(bidangId) },
                    { kodeKegiatan: { equals: kodeKegiatan, mode: 'insensitive' } }
                ],
                NOT: { id: targetId }
            }
        });

        if (existingSub) {
            const msg = existingSub.kodeKegiatan === kodeKegiatan
                ? "Kode Rekening sudah digunakan"
                : "Nama Sub Kegiatan sudah ada di bidang ini";
            return NextResponse.json({ error: msg }, { status: 400 });
        }

        const updated = await prisma.subKegiatan.update({
            where: { id: targetId },
            data: {
                nama: nama,
                kodeKegiatan: kodeKegiatan, // Pastikan ini diupdate
                bidangId: parseInt(bidangId),
                paguAnggaran: parseFloat(paguAnggaran) // Pastikan ini diupdate
            }
        });

        return NextResponse.json(updated);
    } catch (error: unknown) {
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
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const { id } = await params;
        const targetId = parseInt(id);

        await prisma.subKegiatan.delete({
            where: { id: targetId }
        });

        return NextResponse.json({ message: "Sub Kegiatan berhasil dihapus" });
    } catch (error: unknown) {
        console.error("DELETE_SUB_KEGIATAN_ERROR:", error);
        return NextResponse.json(
            { error: "Gagal menghapus data. Pastikan data tidak terikat dengan tabel lain." },
            { status: 500 }
        );
    }
}