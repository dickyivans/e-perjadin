import { tolakAkses } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const { id } = await params;
        const targetId = parseInt(id);

        const body = await req.json();
        // PERBAIKAN: Ambil kodeSurat dari body
        const { nama, perangkatDaerahId, kodeSurat } = body;

        if (isNaN(targetId)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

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

        const updated = await prisma.bidang.update({
            where: { id: targetId },
            data: {
                nama: nama,
                kodeSurat: kodeSurat, // Sekarang sudah terdefinisi
                perangkatDaerahId: parseInt(perangkatDaerahId)
            }
        });

        return NextResponse.json(updated);
    } catch (error: unknown) {
        console.error("PATCH_ERROR:", error);
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json(
            { error: "Gagal memperbarui data: " + message },
            { status: 500 }
        );
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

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