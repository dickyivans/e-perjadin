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
        const body = await req.json();
        const { nama, alamat, kodepos, telp, faks, website, email } = body;

        const resolvedParams = await params;
        const id = parseInt(resolvedParams.id);

        if (isNaN(id)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        const existingOPD = await prisma.perangkatDaerah.findFirst({
            where: {
                nama: { equals: nama, mode: 'insensitive' },
                NOT: { id: id }
            }
        });

        if (existingOPD) {
            return NextResponse.json({ error: "Nama Perangkat Daerah sudah terdaftar" }, { status: 400 });
        }

        const updated = await prisma.perangkatDaerah.update({
            where: { id: id },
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

        return NextResponse.json(updated);
    } catch (error) {
        console.error("Update Error:", error);
        return NextResponse.json({ error: "Gagal memperbarui data" }, { status: 500 });
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const resolvedParams = await params;
        const id = parseInt(resolvedParams.id);

        await prisma.perangkatDaerah.delete({ where: { id: id } });
        return NextResponse.json({ message: "Berhasil dihapus" });
    } catch (error) {
        return NextResponse.json({ error: "Gagal menghapus. Data ini mungkin masih digunakan." }, { status: 500 });
    }
}