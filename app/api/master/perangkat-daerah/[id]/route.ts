import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> } // Definisikan params sebagai Promise
) {
    try {
        const { nama } = await req.json();

        // 1. Unwrapping params menggunakan await (Wajib di Next.js 15+)
        const resolvedParams = await params;
        const id = parseInt(resolvedParams.id);

        if (isNaN(id)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        // 2. Cek apakah nama sudah digunakan oleh OPD lain (Case Insensitive)
        const existingOPD = await prisma.perangkatDaerah.findFirst({
            where: {
                nama: {
                    equals: nama,
                    mode: 'insensitive' // Mengabaikan huruf besar/kecil
                },
                NOT: { id: id }
            }
        });

        if (existingOPD) {
            return NextResponse.json(
                { error: "Nama Perangkat Daerah sudah terdaftar" },
                { status: 400 }
            );
        }

        // 3. Eksekusi Update
        const updated = await prisma.perangkatDaerah.update({
            where: { id: id },
            data: { nama: nama }
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error("Update Error:", error);
        return NextResponse.json(
            { error: "Gagal memperbarui data" },
            { status: 500 }
        );
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const resolvedParams = await params;
        const id = parseInt(resolvedParams.id);

        await prisma.perangkatDaerah.delete({
            where: { id: id }
        });

        return NextResponse.json({ message: "Berhasil dihapus" });
    } catch (error) {
        return NextResponse.json(
            { error: "Gagal menghapus. Data ini mungkin masih digunakan oleh Bidang atau Pegawai." },
            { status: 500 }
        );
    }
}