import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        // 1. Ambil ID dari params (Wajib di-await untuk Next.js 15)
        const { id } = await params;
        const targetId = parseInt(id);

        // 2. Ambil data dari body
        const body = await req.json();
        const { nama, perangkatDaerahId } = body;

        if (isNaN(targetId)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        // 3. Cek duplikasi nama di PD yang sama (kecuali data ini sendiri)
        const duplicate = await prisma.bidang.findFirst({
            where: {
                nama: { equals: nama, mode: 'insensitive' },
                perangkatDaerahId: parseInt(perangkatDaerahId),
                NOT: { id: targetId }
            }
        });

        if (duplicate) {
            return NextResponse.json(
                { error: "Nama bidang sudah terdaftar di Perangkat Daerah ini" },
                { status: 400 }
            );
        }

        // 4. Update data
        const updated = await prisma.bidang.update({
            where: { id: targetId },
            data: {
                nama: nama,
                perangkatDaerahId: parseInt(perangkatDaerahId)
            }
        });

        return NextResponse.json(updated);
    } catch (error: any) {
        console.error("PATCH_ERROR:", error);
        return NextResponse.json(
            { error: "Gagal memperbarui data: " + error.message },
            { status: 500 }
        );
    }
}

// Tambahkan DELETE sekalian agar tidak 404 saat hapus data
export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        await prisma.bidang.delete({
            where: { id: parseInt(id) }
        });
        return NextResponse.json({ message: "Data dihapus" });
    } catch (error) {
        return NextResponse.json({ error: "Gagal menghapus data" }, { status: 500 });
    }
}