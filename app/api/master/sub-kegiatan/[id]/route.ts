import { tolakAkses } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tahunValid } from "@/lib/anggaran";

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
        const { nama, bidangId, kodeKegiatan, paguAnggaran, tahun } = await req.json();

        if (isNaN(targetId)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }
        if (!tahunValid(tahun)) return NextResponse.json({ error: "Tahun anggaran tidak valid" }, { status: 400 });

        const sekarang = await prisma.subKegiatan.findUnique({
            where: { id: targetId },
            select: { tahun: true, _count: { select: { pengajuan: true, rekening: true } } },
        });
        if (!sekarang) return NextResponse.json({ error: "Sub Kegiatan tidak ditemukan" }, { status: 404 });
        if (sekarang.tahun !== Number(tahun) && sekarang._count.pengajuan > 0) {
            return NextResponse.json({ error: "Tahun tidak bisa diubah karena sudah ada pengajuan" }, { status: 400 });
        }

        // Cek apakah sub kegiatan dengan kode yang sama sudah ada (opsional tapi disarankan)
        const existingSub = await prisma.subKegiatan.findFirst({
            where: {
                OR: [
                    { nama: { equals: nama, mode: 'insensitive' }, bidangId: parseInt(bidangId) },
                    { kodeKegiatan: { equals: kodeKegiatan, mode: 'insensitive' } }
                ],
                tahun: Number(tahun),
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
                tahun: Number(tahun),
                // Bila ada rincian DPA, pagu selalu jumlah rinciannya
                ...(sekarang._count.rekening === 0 ? { paguAnggaran: parseFloat(paguAnggaran) } : {})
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

        // Log perubahan pagu ikut dihapus; bila ada pengajuan, database menolak dan semuanya batal
        await prisma.$transaction([
            prisma.logAnggaran.deleteMany({ where: { subKegiatanId: targetId, pengajuanId: null } }),
            prisma.subKegiatan.delete({ where: { id: targetId } }),
        ]);

        return NextResponse.json({ message: "Sub Kegiatan berhasil dihapus" });
    } catch (error: unknown) {
        console.error("DELETE_SUB_KEGIATAN_ERROR:", error);
        return NextResponse.json(
            { error: "Gagal menghapus data. Pastikan data tidak terikat dengan tabel lain." },
            { status: 500 }
        );
    }
}